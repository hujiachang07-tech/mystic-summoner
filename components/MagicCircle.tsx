
import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { createRuneTexture, createTalismanTexture, createTriangleTexture, createHaloTexture } from '../utils/textures';

const RING_LAYERS = [
  { scale: 0.8, speed: 2.0, z: 0.05, opacity: 1.0, width: 1.0 },   
  { scale: 1.3, speed: -1.2, z: 0.04, opacity: 0.9, width: 0.9 },  
  { scale: 1.8, speed: 0.8, z: 0.03, opacity: 0.8, width: 1.1 },   
  { scale: 2.4, speed: -0.5, z: 0.02, opacity: 0.7, width: 0.8 },  
  { scale: 3.2, speed: 0.3, z: 0.01, opacity: 0.5, width: 1.2 },   
];

const TRANSITION_TIME = 0.6; 

const MagicCircle: React.FC = () => {
  // --- Hand & State Hooks ---
  const hands = useStore(state => state.hands);
  const isGestureActive = useStore(state => state.isGestureActive);
  const isDualCombo = useStore(state => state.isDualCombo);
  const isTriangle = useStore(state => state.isTriangle);
  const is3DMode = useStore(state => state.is3DMode);
  const isClasped = useStore(state => state.isClasped);
  
  const gestureDuration = useStore(state => state.gestureDuration);
  const arrayStyle = useStore(state => state.arrayStyle);
  const handPosition = useStore(state => state.handPosition); // Midpoint or Single
  
  // --- Textures ---
  const texture = useMemo(() => createRuneTexture(arrayStyle), [arrayStyle]);
  const triangleTexture = useMemo(() => createTriangleTexture(arrayStyle), [arrayStyle]);
  const haloTexture = useMemo(() => createHaloTexture(arrayStyle), [arrayStyle]);

  const talismanTextures = useMemo(() => [
      createTalismanTexture(arrayStyle, 0),
      createTalismanTexture(arrayStyle, 1),
      createTalismanTexture(arrayStyle, 2),
      createTalismanTexture(arrayStyle, 3),
      createTalismanTexture(arrayStyle, 4)
  ], [arrayStyle]);

  const [currentTalismanIndex, setCurrentTalismanIndex] = useState(0);

  useEffect(() => {
      if (isGestureActive && gestureDuration < 0.1) {
          setCurrentTalismanIndex(Math.floor(Math.random() * 5));
      }
  }, [isGestureActive, gestureDuration]);

  // --- Geometry ---
  const talismanGeometry = useMemo(() => {
     // Enlarged size for the center held talisman (1.4 x 3.4)
     const geo = new THREE.PlaneGeometry(1.4, 3.4, 12, 12);
     const pos = geo.attributes.position;
     for(let i=0; i<pos.count; i++){
       const x = pos.getX(i);
       const z = pos.getZ(i);
       // Adjust curvature for larger width
       pos.setZ(i, z + Math.pow(x, 2) * 0.2);
     }
     geo.computeVertexNormals();
     return geo;
  }, []);

  // --- Render Refs ---
  const groupRef = useRef<THREE.Group>(null);
  const triangleGroupRef = useRef<THREE.Group>(null);
  const threeDGroupRef = useRef<THREE.Group>(null); // For 3D mode
  const haloRef = useRef<THREE.Mesh>(null); // Halo Ref
  const talismanRef = useRef<THREE.Mesh>(null);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const triangleLayerRefs = useRef<(THREE.Mesh | null)[]>([]);
  const threeDRingsRef = useRef<(THREE.Mesh | null)[]>([]);

  const targetPos = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, delta) => {
    const viewport = state.viewport;
    
    // Smooth Follow
    targetPos.current.set(
      (handPosition.x * viewport.width) / 2, 
      (handPosition.y * viewport.height) / 2, 
      0
    );

    if (groupRef.current) groupRef.current.position.lerp(targetPos.current, 0.15);
    if (triangleGroupRef.current) triangleGroupRef.current.position.lerp(targetPos.current, 0.15);
    if (talismanRef.current) talismanRef.current.position.lerp(targetPos.current, 0.15);
    if (threeDGroupRef.current) threeDGroupRef.current.position.lerp(targetPos.current, 0.15);

    // --- HALO ANIMATION (Follows hands but vertically offset) ---
    if (haloRef.current) {
        // Offset for Head (approximate)
        const headOffset = 0.4 * viewport.height / 2;
        const headPos = targetPos.current.clone().add(new THREE.Vector3(0, headOffset, -1));
        
        haloRef.current.position.lerp(headPos, 0.1);
        haloRef.current.rotation.z += delta * 0.2;
        
        // Pulse
        const pulse = 1.0 + Math.sin(state.clock.elapsedTime * 2) * 0.05;
        
        let targetScale = 0;
        if (isClasped) targetScale = 2.0 * pulse; // Visible when clasped
        
        const currentScale = haloRef.current.scale.x;
        const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * 3);
        
        haloRef.current.scale.setScalar(nextScale);
        haloRef.current.visible = nextScale > 0.01;
    }

    // --- STANDARD RING ANIMATION ---
    if (groupRef.current) {
        ringRefs.current.forEach((mesh, i) => {
            if (!mesh) return;
            const config = RING_LAYERS[i];
            
            // Speed up if dual combo
            let speed = config.speed * (1 + gestureDuration * 0.3);
            if (isDualCombo) speed *= 3;
            
            mesh.rotation.z += delta * speed;
        });

        let targetScale = 0;
        // Show Standard Rings if Gesture Active AND Not Triangle AND Not 3D AND Not Clasped
        if (isGestureActive && !isTriangle && !is3DMode && !isClasped && gestureDuration > TRANSITION_TIME) {
             targetScale = isDualCombo ? 2.2 : 1.5;
        }

        const lerpSpeed = isGestureActive ? 3 : 10; 
        const currentScale = groupRef.current.scale.x;
        const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * lerpSpeed);
        
        groupRef.current.scale.setScalar(nextScale);
        groupRef.current.visible = nextScale > 0.01;
    }

    // --- TRIANGLE ANIMATION ---
    if (triangleGroupRef.current) {
        // Rotate triangle layers
        if (triangleLayerRefs.current[0]) triangleLayerRefs.current[0].rotation.z += delta * 0.5;
        if (triangleLayerRefs.current[1]) triangleLayerRefs.current[1].rotation.z -= delta * 0.5;
        if (triangleLayerRefs.current[2]) {
            const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.2;
            triangleLayerRefs.current[2].scale.setScalar(s);
        }

        let targetScale = 0;
        if (isTriangle && !is3DMode && !isClasped) targetScale = 2.0;

        const currentScale = triangleGroupRef.current.scale.x;
        const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * 4);
        
        triangleGroupRef.current.scale.setScalar(nextScale);
        triangleGroupRef.current.visible = nextScale > 0.01;
    }

    // --- 3D MODE ANIMATION ---
    if (threeDGroupRef.current) {
        // Rotate the 3 orthogonal rings
        if (threeDRingsRef.current[0]) threeDRingsRef.current[0].rotation.z += delta * 0.5;
        if (threeDRingsRef.current[1]) threeDRingsRef.current[1].rotation.z -= delta * 0.8;
        if (threeDRingsRef.current[2]) threeDRingsRef.current[2].rotation.z += delta * 1.2;
        
        // Interactive Rotation Control based on Hand Position
        if (is3DMode) {
             // Map hand X/Y (-1 to 1) to rotation angles
             // X position controls Y rotation (Yaw)
             // Y position controls X rotation (Pitch) - Inverted for natural tilt
             const targetRotX = -handPosition.y * 2.0;
             const targetRotY = handPosition.x * 2.0;
             
             // Smoothly lerp towards target rotation
             threeDGroupRef.current.rotation.x = THREE.MathUtils.lerp(threeDGroupRef.current.rotation.x, targetRotX, delta * 3);
             threeDGroupRef.current.rotation.y = THREE.MathUtils.lerp(threeDGroupRef.current.rotation.y, targetRotY, delta * 3);
        } else {
             // Idle spin if not active
             threeDGroupRef.current.rotation.y += delta * 0.2;
        }
        
        // Oscillation
        threeDGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;

        let targetScale = 0;
        if (is3DMode) targetScale = 2.5;
        
        const currentScale = threeDGroupRef.current.scale.x;
        const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * 2);

        threeDGroupRef.current.scale.setScalar(nextScale);
        threeDGroupRef.current.visible = nextScale > 0.01;
    }

    // --- TALISMAN ANIMATION ---
    if (talismanRef.current) {
        let talismanScale = 0;
        
        // Hide large talisman if 3D mode is active to avoid clipping/clutter
        // Also hide if Clasped to show Halo clearly
        if (isGestureActive && !isTriangle && !is3DMode && !isClasped) {
            if (gestureDuration < TRANSITION_TIME) {
                // Intro phase
                talismanScale = 1.0; 
                talismanRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2) * 0.05;
                talismanRef.current.rotation.x = Math.sin(state.clock.elapsedTime) * 0.1;
            } else {
                // Transition phase
                talismanScale = 0;
                talismanRef.current.rotation.z += delta * 15;
            }
        }

        const currentTScale = talismanRef.current.scale.x;
        const nextTScale = THREE.MathUtils.lerp(currentTScale, talismanScale, delta * 5);
        
        talismanRef.current.scale.setScalar(nextTScale); 
        talismanRef.current.visible = nextTScale > 0.01;
    }
  });

  // --- Materials ---
  const baseMaterialProps = useMemo(() => ({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: texture,
  }), [texture]);

  const triangleMaterialProps = useMemo(() => ({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: triangleTexture,
  }), [triangleTexture]);

  const haloMaterialProps = useMemo(() => ({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: haloTexture,
    color: 0xffdd44,
  }), [haloTexture]);

  const baseColor = useMemo(() => {
     switch(arrayStyle) {
         case 'CYBER': return new THREE.Color('#00ffff');
         case 'ANCIENT': return new THREE.Color('#ff3300');
         default: return new THREE.Color('#ffaa00');
     }
  }, [arrayStyle]);

  return (
    <>
      {/* 0. Halo Group (Behind Hands/Head) */}
      <mesh ref={haloRef} visible={false} position={[0,0,-1]}>
         <planeGeometry args={[2.5, 2.5]} />
         <meshBasicMaterial {...haloMaterialProps} />
      </mesh>

      {/* 1. Standard Ring Group */}
      <group ref={groupRef} visible={false}>
        <pointLight 
          distance={6} 
          intensity={isGestureActive ? 4 + gestureDuration : 0} 
          color={baseColor} 
        />
        {RING_LAYERS.map((config, i) => (
          <mesh 
              key={i} 
              ref={el => ringRefs.current[i] = el} 
              position={[0, 0, config.z]}
          >
              <planeGeometry args={[config.scale, config.scale]} />
              <meshBasicMaterial 
                  {...baseMaterialProps} 
                  opacity={config.opacity}
                  color={baseColor}
              />
          </mesh>
        ))}
      </group>

      {/* 2. Triangle Array Group */}
      <group ref={triangleGroupRef} visible={false}>
         <pointLight distance={8} intensity={6} color="#d8b4fe" />
         {/* Main Triangle */}
         <mesh ref={el => triangleLayerRefs.current[0] = el}>
            <planeGeometry args={[3, 3]} />
            <meshBasicMaterial {...triangleMaterialProps} color={baseColor} />
         </mesh>
         {/* Inverted Triangle */}
         <mesh ref={el => triangleLayerRefs.current[1] = el} rotation={[0,0,Math.PI]}>
            <planeGeometry args={[3, 3]} />
            <meshBasicMaterial {...triangleMaterialProps} opacity={0.5} color="#ffffff" />
         </mesh>
         {/* Core */}
         <mesh ref={el => triangleLayerRefs.current[2] = el} position={[0,0,0.1]}>
             <circleGeometry args={[0.3, 32]} />
             <meshBasicMaterial color="#ffffff" transparent opacity={0.8} blending={THREE.AdditiveBlending} />
         </mesh>
      </group>

      {/* 3. 3D Stereoscopic Array Group (Gyroscope) */}
      <group ref={threeDGroupRef} visible={false}>
          <pointLight distance={10} intensity={8} color={baseColor} />
          
          {/* Ring X (Flat) */}
          <mesh ref={el => threeDRingsRef.current[0] = el} rotation={[0,0,0]}>
             <planeGeometry args={[2, 2]} />
             <meshBasicMaterial {...baseMaterialProps} color={baseColor} side={THREE.DoubleSide} />
          </mesh>

          {/* Ring Y (Vertical) */}
          <mesh ref={el => threeDRingsRef.current[1] = el} rotation={[Math.PI/2, 0, 0]}>
             <planeGeometry args={[1.8, 1.8]} />
             <meshBasicMaterial {...baseMaterialProps} color={baseColor} side={THREE.DoubleSide} />
          </mesh>

          {/* Ring Z (Vertical Alt) */}
          <mesh ref={el => threeDRingsRef.current[2] = el} rotation={[0, Math.PI/2, 0]}>
             <planeGeometry args={[1.6, 1.6]} />
             <meshBasicMaterial {...baseMaterialProps} color={baseColor} side={THREE.DoubleSide} />
          </mesh>
          
          {/* Central 3D Core */}
          <mesh rotation={[0.5, 0.5, 0]}>
             <icosahedronGeometry args={[0.4, 0]} />
             <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.6} />
          </mesh>
          <mesh>
             <sphereGeometry args={[0.2, 16, 16]} />
             <meshBasicMaterial color={baseColor} transparent opacity={0.8} blending={THREE.AdditiveBlending} />
          </mesh>
      </group>

      {/* 4. Held Talisman */}
      <mesh ref={talismanRef} visible={false} geometry={talismanGeometry}>
          <meshBasicMaterial 
            map={talismanTextures[currentTalismanIndex]} 
            transparent 
            side={THREE.DoubleSide} 
            color={0xffffff}
          />
      </mesh>
    </>
  );
};

export default MagicCircle;
