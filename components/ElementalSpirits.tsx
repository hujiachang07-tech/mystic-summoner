import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { ElementType } from '../types';
import { createSoftParticleTexture } from '../utils/textures';

const PARTICLE_COUNT = 2000;

const ElementalSpirits: React.FC = () => {
    const activeElement = useStore(state => state.activeElement);
    const handPosition = useStore(state => state.handPosition);
    const texture = useMemo(() => createSoftParticleTexture(), []);
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const dummy = useMemo(() => new THREE.Object3D(), []);

    // Particle State
    const particles = useMemo(() => {
        return new Array(PARTICLE_COUNT).fill(0).map(() => ({
            pos: new THREE.Vector3((Math.random()-0.5)*5, (Math.random()-0.5)*5, 0),
            vel: new THREE.Vector3(),
            color: new THREE.Color(),
            size: Math.random(),
            offset: Math.random() * 100,
            active: false
        }));
    }, []);

    useFrame((state, delta) => {
        if (!meshRef.current) return;
        
        const { width, height } = state.viewport;
        const targetX = (handPosition.x * width) / 2;
        const targetY = (handPosition.y * height) / 2;
        const target = new THREE.Vector3(targetX, targetY, 0);
        
        const isActive = activeElement !== ElementType.NONE;

        particles.forEach((p, i) => {
            const time = state.clock.elapsedTime + p.offset;
            
            // --- Logic based on Element Type ---
            if (activeElement === ElementType.FIRE) {
                // FIRE: Aggressive, upward tendency, erratic, orange/red
                if (isActive) {
                    const dist = p.pos.distanceTo(target);
                    // Attraction to hand
                    const force = target.clone().sub(p.pos).normalize().multiplyScalar(dist * 2.0);
                    p.vel.add(force.multiplyScalar(delta));
                    
                    // Natural Fire rise
                    p.vel.y += delta * 2.0;
                    
                    // Chaos
                    p.vel.x += (Math.random() - 0.5) * delta * 5;
                    p.vel.z += (Math.random() - 0.5) * delta * 5;
                } else {
                    p.vel.multiplyScalar(0.95);
                }
                
                // Color Pulse
                const heat = Math.sin(time * 5) * 0.5 + 0.5;
                p.color.setHSL(0.05 + heat * 0.1, 1.0, 0.5); // Orange to Yellow
                
            } else if (activeElement === ElementType.WATER) {
                // WATER: Smooth, flowing, gravity affected but fluid, Blue/Cyan
                if (isActive) {
                    const dist = p.pos.distanceTo(target);
                    const force = target.clone().sub(p.pos).normalize().multiplyScalar(1.5); // Softer attraction
                    
                    // Swirl
                    const perp = new THREE.Vector3(-force.y, force.x, 0).multiplyScalar(1.0);
                    p.vel.add(force.add(perp).multiplyScalar(delta));
                    
                    // Sine wave flow
                    p.vel.x += Math.sin(time * 2) * delta;
                    p.vel.y += Math.cos(time * 2) * delta;
                }
                
                p.vel.multiplyScalar(0.98); // Drag
                p.color.setHSL(0.55 + Math.sin(time)*0.05, 0.8, 0.6); // Cyan/Blue
                
            } else if (activeElement === ElementType.METAL) {
                // METAL: Rigid, sharp turns, orbiting, Gold/Silver
                if (isActive) {
                    // Orbit logic
                    const dist = p.pos.distanceTo(target);
                    const angle = Math.atan2(p.pos.y - targetY, p.pos.x - targetX);
                    const orbitSpeed = 2.0 + (1.0/Math.max(0.1, dist));
                    
                    const nextAngle = angle + delta * orbitSpeed;
                    const idealX = targetX + Math.cos(nextAngle) * Math.min(dist, 1.5);
                    const idealY = targetY + Math.sin(nextAngle) * Math.min(dist, 1.5);
                    
                    // Spring force to ideal orbit position
                    p.vel.x += (idealX - p.pos.x) * 10 * delta;
                    p.vel.y += (idealY - p.pos.y) * 10 * delta;
                    
                    // Z-axis rigid structure
                    const targetZ = Math.sin(time + i) * 0.5;
                    p.vel.z += (targetZ - p.pos.z) * 5 * delta;
                }
                
                p.vel.multiplyScalar(0.90); // High drag for sharp stops
                p.color.setHSL(0.12, 0.8, 0.4 + Math.sin(time*10)*0.2); // Gold metallic flash
            } else {
                // Dissipate if nothing active
                p.vel.multiplyScalar(0.9);
                p.color.multiplyScalar(0.95); // Fade out
            }

            // Update Physics
            p.pos.addScaledVector(p.vel, delta);
            
            // Render
            dummy.position.copy(p.pos);
            const scale = isActive ? p.size * (0.1 + Math.sin(time)*0.05) : p.size * 0.01;
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
            meshRef.current.setColorAt(i, p.color);
        });

        meshRef.current.instanceMatrix.needsUpdate = true;
        if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
            <planeGeometry args={[0.2, 0.2]} />
            <meshBasicMaterial 
                map={texture} 
                transparent 
                blending={THREE.AdditiveBlending} 
                depthWrite={false} 
            />
        </instancedMesh>
    );
};

export default ElementalSpirits;