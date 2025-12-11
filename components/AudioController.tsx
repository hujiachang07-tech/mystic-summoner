
import React, { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { audio } from '../utils/audio';

const AudioController: React.FC = () => {
    const isGestureActive = useStore(state => state.isGestureActive);
    const gestureDuration = useStore(state => state.gestureDuration);
    const pushTrigger = useStore(state => state.pushTrigger);
    const isMuted = useStore(state => state.isMuted);
    const isTriangle = useStore(state => state.isTriangle);
    const isHandDetected = useStore(state => state.isHandDetected);
    
    // Init audio on first hand detection or interaction
    useEffect(() => {
        if (isHandDetected) {
            audio.init();
            audio.resume();
        }
    }, [isHandDetected]);

    // Handle Mute
    useEffect(() => {
        audio.setMuted(isMuted);
    }, [isMuted]);

    // Update Hum based on Gesture Intensity
    useEffect(() => {
        let intensity = 0;
        if (isGestureActive) {
            // Ramp up intensity based on duration, cap at 1.0
            intensity = Math.min(gestureDuration / 2.0, 1.0);
            if (isTriangle) intensity += 0.2; // Stronger for triangle
        }
        audio.updateHum(intensity);
    }, [isGestureActive, gestureDuration, isTriangle]);

    // Push/Explosion Event
    const lastPushRef = useRef(0);
    useEffect(() => {
        if (pushTrigger > lastPushRef.current) {
            lastPushRef.current = pushTrigger;
            audio.playEnergyRelease();
        }
    }, [pushTrigger]);

    // Ambient Resume check
    useEffect(() => {
        const handleInteract = () => {
            audio.init();
            audio.resume();
        };
        window.addEventListener('click', handleInteract);
        window.addEventListener('touchstart', handleInteract);
        return () => {
            window.removeEventListener('click', handleInteract);
            window.removeEventListener('touchstart', handleInteract);
        }
    }, []);

    return null;
};

export default AudioController;
