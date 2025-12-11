
import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { useStore } from '../store';
import { HandData } from '../types';

const HandInput: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  
  const setHands = useStore(state => state.setHands);
  const triggerPush = useStore(state => state.triggerPush);
  const setTriangle = useStore(state => state.setTriangle);
  const setClasped = useStore(state => state.setClasped);
  const set3DMode = useStore(state => state.set3DMode);
  const setRadiating = useStore(state => state.setRadiating);
  
  // Refs for loop
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  
  // Velocity Logic State per hand
  const lastHandsRef = useRef<Map<number, { x: number, y: number, z: number, time: number }>>(new Map());
  const pushCooldownRef = useRef(0);

  useEffect(() => {
    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        handLandmarkerRef.current = handLandmarker;
        startCamera();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        setLoading(false);
      }
    };

    setupMediaPipe();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const startCamera = async () => {
    if (!videoRef.current) return;
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        }
      });
      
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener('loadeddata', predictWebcam);
      setLoading(false);
    } catch (err) {
      console.error("Camera access denied:", err);
      setLoading(false);
    }
  };

  const predictWebcam = () => {
    if (!videoRef.current || !canvasRef.current || !handLandmarkerRef.current) return;

    const currentTime = performance.now();
    lastTimeRef.current = currentTime;

    // Detect hands
    const startTimeMs = performance.now();
    const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

    const ctx = canvasRef.current.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    const drawingUtils = ctx ? new DrawingUtils(ctx) : null;

    const detectedHands: HandData[] = [];
    const now = performance.now();
    
    // Triangle Detection vars
    let indexTips: {x: number, y: number, z: number}[] = [];
    let thumbTips: {x: number, y: number, z: number}[] = [];
    let wrists: {x: number, y: number, z: number}[] = [];
    
    let isRadiatingFrame = false;

    if (results.landmarks && results.landmarks.length > 0) {
      results.landmarks.forEach((landmarks, index) => {
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];
        const thumbTip = landmarks[4];
        const wrist = landmarks[0];
        
        indexTips.push(indexTip);
        thumbTips.push(thumbTip);
        wrists.push(wrist);

        const centerX = (landmarks[0].x + landmarks[5].x + landmarks[17].x) / 3;
        const centerY = (landmarks[0].y + landmarks[5].y + landmarks[17].y) / 3;
        const centerZ = (landmarks[0].z + landmarks[5].z + landmarks[17].z) / 3;

        // --- Basic Gesture Detection ---
        
        // Pinch
        const pinchDist = Math.sqrt(
          Math.pow(indexTip.x - middleTip.x, 2) +
          Math.pow(indexTip.y - middleTip.y, 2) +
          Math.pow(indexTip.z - middleTip.z, 2)
        );
        const isPinch = pinchDist < 0.06;

        // Calculate Extension (Distance from wrist vs PIP distance from wrist)
        const isExtended = (tipIdx: number, pipIdx: number) => {
             const dTip = Math.sqrt(Math.pow(landmarks[tipIdx].x - wrist.x, 2) + Math.pow(landmarks[tipIdx].y - wrist.y, 2));
             const dPip = Math.sqrt(Math.pow(landmarks[pipIdx].x - wrist.x, 2) + Math.pow(landmarks[pipIdx].y - wrist.y, 2));
             return dTip > dPip * 1.2; // Tip needs to be significantly further
        };

        const indexExt = isExtended(8, 6);
        const middleExt = isExtended(12, 10);
        const ringExt = isExtended(16, 14);
        const pinkyExt = isExtended(20, 18);
        const thumbExt = isExtended(4, 2);

        // Palm Open Detection
        const isPalmOpen = indexExt && middleExt && ringExt && pinkyExt && !isPinch;

        // Radiating Gesture (Thumb, Index, Pinky extended; Middle, Ring folded)
        const isRadiatingHand = thumbExt && indexExt && pinkyExt && !middleExt && !ringExt;
        if (isRadiatingHand) isRadiatingFrame = true;

        const normX = (1 - centerX) * 2 - 1;
        const normY = (1 - centerY) * 2 - 1;

        let velocity = 0;
        let vy = 0;
        const last = lastHandsRef.current.get(index);
        
        if (last) {
            const dt = (now - last.time) / 1000;
            if (dt > 0 && dt < 0.5) {
                const dx = normX - last.x;
                const dy = normY - last.y;
                velocity = Math.sqrt(dx*dx + dy*dy) / dt;
                
                // Vertical Velocity: dy is positive when moving UP (from -1 bottom to 1 top)
                vy = dy / dt;
            }
        }
        
        lastHandsRef.current.set(index, { x: normX, y: normY, z: centerZ, time: now });

        if (isPalmOpen && velocity > 4.5 && now - pushCooldownRef.current > 1000) {
            triggerPush();
            pushCooldownRef.current = now;
        }

        if (isPalmOpen && vy > 1.8 && !useStore.getState().is3DMode) {
             set3DMode(true);
        }

        detectedHands.push({
            id: index,
            position: { x: normX, y: normY, z: centerZ },
            velocity,
            isPinch,
            isPalm: isPalmOpen
        });
      });
    } else {
        lastHandsRef.current.clear();
        setClasped(false);
        set3DMode(false);
    }
    
    // --- Complex Gesture Recognition ---

    // 1. Triangle
    let isTriangle = false;
    if (detectedHands.length === 2 && indexTips.length === 2 && thumbTips.length === 2) {
        const dIndex = Math.sqrt(
            Math.pow(indexTips[0].x - indexTips[1].x, 2) + 
            Math.pow(indexTips[0].y - indexTips[1].y, 2)
        );
        const dThumb = Math.sqrt(
            Math.pow(thumbTips[0].x - thumbTips[1].x, 2) + 
            Math.pow(thumbTips[0].y - thumbTips[1].y, 2)
        );
        if (dIndex < 0.08 && dThumb < 0.08) {
            isTriangle = true;
        }
    }
    setTriangle(isTriangle);

    // 2. Clasped Hands
    const currentClasped = useStore.getState().isClasped;
    let newClasped = false;
    
    if (detectedHands.length === 2 && wrists.length === 2) {
        const dWrist = Math.sqrt(
            Math.pow(wrists[0].x - wrists[1].x, 2) + 
            Math.pow(wrists[0].y - wrists[1].y, 2)
        );
        
        if (dWrist < 0.15) {
            newClasped = true;
        }
        
        if (currentClasped && dWrist > 0.25) {
            set3DMode(true);
            newClasped = false; 
        }
    }

    if (newClasped !== currentClasped) {
        setClasped(newClasped);
    }

    setRadiating(isRadiatingFrame);
    
    setHands(detectedHands);
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-black">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black text-cyan-500 font-mono animate-pulse z-50">
          Initializing Vision System...
        </div>
      )}
      
      {/* Video Background */}
      <video 
        ref={videoRef} 
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-90" 
        autoPlay 
        playsInline 
        muted 
      />
      
      {/* Canvas for Debug/Landmarks */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-30 pointer-events-none" 
        width={1280} 
        height={720} 
      />
      
      {/* Status Indicators */}
      <div className="absolute bottom-4 right-4 flex gap-2 z-50">
         {useStore.getState().isTriangle && <div className="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_10px_#a855f7]" title="Triangle Active" />}
         {useStore.getState().isClasped && <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_10px_#eab308]" title="Clasped Active" />}
         {useStore.getState().is3DMode && <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" title="3D Mode Active" />}
         {useStore.getState().isRadiating && <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_10px_#06b6d4]" title="Radiating Active" />}
      </div>
    </div>
  );
};

export default HandInput;
