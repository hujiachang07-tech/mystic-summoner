
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';

const PARTICLE_COUNT = 18000;
const BOUNDS = 4.0;

const ParticleBuddha: React.FC = () => {
    const isRadiating = useStore(state => state.isRadiating);
    const handPosition = useStore(state => state.handPosition);
    
    const pointsRef = useRef<THREE.Points>(null);
    const targetPositionsRef = useRef<Float32Array>(null);
    const originalPositionsRef = useRef<Float32Array>(null);
    
    // Generate particles
    const { positions, colors, sizes } = useMemo(() => {
        const pos = new Float32Array(PARTICLE_COUNT * 3);
        const col = new Float32Array(PARTICLE_COUNT * 3);
        const siz = new Float32Array(PARTICLE_COUNT);
        const targetPos = new Float32Array(PARTICLE_COUNT * 3);
        const originalPos = new Float32Array(PARTICLE_COUNT * 3);

        const color1 = new THREE.Color('#ffd700'); // Gold
        const color2 = new THREE.Color('#ff8c00'); // Dark Orange
        const tempColor = new THREE.Color();

        let i = 0;
        let attempts = 0;
        
        // --- 1. Generate Target Shape (Buddha SDF approximation) ---
        while (i < PARTICLE_COUNT && attempts < PARTICLE_COUNT * 10) {
            // Random point in box
            const x = (Math.random() - 0.5) * 3.0;
            const y = (Math.random() - 0.5) * 4.0 + 0.5; // Shift up slightly
            const z = (Math.random() - 0.5) * 2.0;
            
            let inside = false;
            
            // SDF Logic
            // Head (Sphere)
            if (x*x + (y-1.1)*(y-1.1) + z*z < 0.18) inside = true;
            // Bun (Sphere)
            else if (x*x + (y-1.55)*(y-1.55) + z*z < 0.05) inside = true;
            // Body (Ellipsoid)
            else if (x*x*1.5 + (y-0.4)*(y-0.4) + z*z*1.8 < 0.5) inside = true;
            // Legs (Flattened Ellipsoid base)
            else if (x*x*0.5 + (y+0.3)*(y+0.3)*5.0 + z*z*0.8 < 0.6) inside = true;
            // Shoulders/Arms (Spheres)
            else if ((x-0.35)*(x-0.35) + (y-0.7)*(y-0.7) + z*z < 0.08) inside = true;
            else if ((x+0.35)*(x+0.35) + (y-0.7)*(y-0.7) + z*z < 0.08) inside = true;
            // Knees
            else if ((x-0.45)*(x-0.45) + (y+0.1)*(y+0.1) + (z-0.3)*(z-0.3) < 0.1) inside = true;
            else if ((x+0.45)*(x+0.45) + (y+0.1)*(y+0.1) + (z-0.3)*(z-0.3) < 0.1) inside = true;

            if (inside) {
                targetPos[i*3] = x;
                targetPos[i*3+1] = y;
                targetPos[i*3+2] = z;
                
                // Start positions (Random cloud)
                const startX = (Math.random() - 0.5) * 10.0;
                const startY = (Math.random() - 0.5) * 10.0;
                const startZ = (Math.random() - 0.5) * 5.0;
                
                pos[i*3] = startX;
                pos[i*3+1] = startY;
                pos[i*3+2] = startZ;
                
                originalPos[i*3] = startX;
                originalPos[i*3+1] = startY;
                originalPos[i*3+2] = startZ;

                // Color gradient based on Y height
                const alpha = (y + 0.5) / 2.0;
                tempColor.lerpColors(color2, color1, alpha);
                col[i*3] = tempColor.r;
                col[i*3+1] = tempColor.g;
                col[i*3+2] = tempColor.b;

                // Size variation
                siz[i] = Math.random(); 
                
                i++;
            }
            attempts++;
        }

        // Fill remaining if constraints too tight (fallback)
        while (i < PARTICLE_COUNT) {
            pos[i*3] = 0; pos[i*3+1] = 0; pos[i*3+2] = 0;
            targetPos[i*3] = 0; targetPos[i*3+1] = 0; targetPos[i*3+2] = 0;
            siz[i] = 0;
            i++;
        }
        
        targetPositionsRef.current = targetPos;
        originalPositionsRef.current = originalPos;

        return { positions: pos, colors: col, sizes: siz };
    }, []);

    // Animation Loop
    useFrame((state, delta) => {
        if (!pointsRef.current || !targetPositionsRef.current || !originalPositionsRef.current) return;

        const posAttr = pointsRef.current.geometry.attributes.position;
        const positions = posAttr.array as Float32Array;
        const targets = targetPositionsRef.current;
        const count = PARTICLE_COUNT;
        
        const { width, height } = state.viewport;
        const handX = (handPosition.x * width) / 2;
        const handY = (handPosition.y * height) / 2;
        
        const time = state.clock.elapsedTime;
        
        // Lerp Speed
        const speed = delta * 3.0;

        for (let i = 0; i < count; i++) {
            const ix = i * 3;
            const iy = i * 3 + 1;
            const iz = i * 3 + 2;

            if (isRadiating) {
                // Move towards Buddha shape (relative to hand position)
                // We add hand position to target
                const tx = targets[ix] + handX;
                const ty = targets[iy] + handY;
                const tz = targets[iz]; // Z stays relative
                
                // Add fluid noise
                const noiseX = Math.sin(time * 2 + i * 0.1) * 0.02;
                const noiseY = Math.cos(time * 3 + i * 0.1) * 0.02;
                
                positions[ix] += (tx + noiseX - positions[ix]) * speed;
                positions[iy] += (ty + noiseY - positions[iy]) * speed;
                positions[iz] += (tz - positions[iz]) * speed;

            } else {
                // Return to floating dust or scatter
                // Let's make them float randomly around hand position but widely
                const tx = handX + Math.sin(time + i) * 2.0;
                const ty = handY + Math.cos(time * 0.8 + i) * 2.0;
                const tz = Math.sin(time * 0.5 + i) * 2.0;
                
                // Slower lerp when dissipating
                positions[ix] += (tx - positions[ix]) * delta * 0.5;
                positions[iy] += (ty - positions[iy]) * delta * 0.5;
                positions[iz] += (tz - positions[iz]) * delta * 0.5;
            }
        }
        
        posAttr.needsUpdate = true;
        
        // Rotate the whole group slowly if radiating
        if (isRadiating) {
            pointsRef.current.rotation.y += delta * 0.2;
        } else {
            pointsRef.current.rotation.y += delta * 0.05;
        }
    });

    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            pixelRatio: { value: window.devicePixelRatio }
        },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            uniform float pixelRatio;
            
            void main() {
                vColor = color;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                // Perspective sizing
                gl_PointSize = size * pixelRatio * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            void main() {
                // Soft circle
                vec2 coord = gl_PointCoord - vec2(0.5);
                float dist = length(coord);
                if (dist > 0.5) discard;
                
                // Soft glow edge
                float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
                
                gl_FragColor = vec4(vColor + vec3(0.3), alpha * 0.8);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    }), []);

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={PARTICLE_COUNT}
                    array={positions}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-color"
                    count={PARTICLE_COUNT}
                    array={colors}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-size"
                    count={PARTICLE_COUNT}
                    array={sizes}
                    itemSize={1}
                />
            </bufferGeometry>
            <primitive object={material} attach="material" />
        </points>
    );
};

export default ParticleBuddha;
