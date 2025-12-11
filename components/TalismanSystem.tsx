
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { createTalismanTexture } from '../utils/textures';
import { audio } from '../utils/audio';

const MAX_TALISMANS = 150; // Increased pool for trails
const SPAWN_DELAY_SUMMON = 0.12;
const SPAWN_DIST_TRAIL = 0.3; // Minimum distance between trail talismans

enum ParticleMode {
    FALLING = 0,
    TRAIL = 1,
    SCATTER = 2,
    RETREAT = 3
}

const TalismanSystem: React.FC = () => {
  const arrayStyle = useStore(state => state.arrayStyle);
  
  // Create 5 meshes for 5 texture variants
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  
  const textures = useMemo(() => [
      createTalismanTexture(arrayStyle, 0),
      createTalismanTexture(arrayStyle, 1),
      createTalismanTexture(arrayStyle, 2),
      createTalismanTexture(arrayStyle, 3),
      createTalismanTexture(arrayStyle, 4)
  ], [arrayStyle]);
  
  const isGestureActive = useStore(state => state.isGestureActive);
  const isPalmOpen = useStore(state => state.isPalmOpen);
  const gestureDuration = useStore(state => state.gestureDuration);
  const handPosition = useStore(state => state.handPosition);
  const pushTrigger = useStore(state => state.pushTrigger);
  
  const lastPushTimeRef = useRef(0);
  const lastTrailPosRef = useRef(new THREE.Vector3());

  // Use SMALLER geometry for falling/trail talismans to not obstruct the view
  const geometry = useMemo(() => {
    // Width 0.4, Height 1.1 (Smaller than previous 0.6x1.6)
    const geo = new THREE.PlaneGeometry(0.4, 1.1, 8, 8);
    const pos = geo.attributes.position;
    for(let i=0; i<pos.count; i++){
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setZ(i, z + Math.pow(x, 2) * 0.4);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const particles = useMemo(() => {
    return new Array(MAX_TALISMANS).fill(0).map(() => ({
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 0,
        active: false,
        phaseOffset: Math.random() * 100, 
        flutterSpeed: 1 + Math.random(),
        variant: 0,
        mode: ParticleMode.FALLING,
        scale: 1.0
    }));
  }, []);

  const dummy = new THREE.Object3D();
  const spawnTimer = useRef(0);

  useFrame((state, delta) => {
    if (meshRefs.current.some(r => !r)) return;

    const viewport = state.viewport;
    const handX = (handPosition.x * viewport.width) / 2;
    const handY = (handPosition.y * viewport.height) / 2;
    
    // --- Event: Push Trigger ---
    if (pushTrigger > lastPushTimeRef.current) {
        lastPushTimeRef.current = pushTrigger;
        // Convert all TRAIL and RETREAT particles to SCATTER
        particles.forEach(p => {
            if (p.active && (p.mode === ParticleMode.TRAIL || p.mode === ParticleMode.RETREAT)) {
                p.mode = ParticleMode.SCATTER;
                p.life = 10.0; // Extend life to allow scale-down death
                p.vel.set(0, 0, -20); // Fly away fast
                p.vel.add(new THREE.Vector3(
                    (Math.random()-0.5) * 5, 
                    (Math.random()-0.5) * 5, 
                    0
                ));
                p.rotVel.set(Math.random()*10, Math.random()*10, Math.random()*10);
            }
        });
    }

    // --- Spawning Logic ---
    
    // 1. Summon Mode (Pinch + Hold)
    if (isGestureActive && gestureDuration > 1.5) {
        spawnTimer.current += delta;
        if (spawnTimer.current > SPAWN_DELAY_SUMMON) {
            spawnTimer.current = 0;
            const p = particles.find(p => !p.active);
            if (p) {
                spawnParticle(p, handX, handY, ParticleMode.FALLING);
                audio.playTalismanSpawn({x: handX, y: handY, z: 0});
            }
        }
    } 
    // 2. Trail Mode (Palm Open + Moving)
    else if (isPalmOpen && !isGestureActive) {
        const dist = lastTrailPosRef.current.distanceTo(new THREE.Vector3(handX, handY, 0));
        
        // Only spawn if hand moved enough to avoid clumping
        if (dist > SPAWN_DIST_TRAIL) {
             const p = particles.find(p => !p.active);
             if (p) {
                 spawnParticle(p, handX, handY, ParticleMode.TRAIL);
                 lastTrailPosRef.current.set(handX, handY, 0);
                 audio.playTalismanSpawn({x: handX, y: handY, z: 0});
             }
        }
    } else {
        spawnTimer.current = 0;
        // Reset trail tracking when hand stops
        if (!isPalmOpen) lastTrailPosRef.current.set(9999, 9999, 0);
    }

    // --- Physics Update ---
    
    const indices = [0, 0, 0, 0, 0];
    const meshes = meshRefs.current;

    for (let i = 0; i < MAX_TALISMANS; i++) {
        const p = particles[i];
        
        if (p.active) {
            p.life -= delta;
            
            // --- Transition Logic ---
            
            // TRAIL -> RETREAT (After 1.0 second, previously 3.0s)
            if (p.mode === ParticleMode.TRAIL && p.life <= 0) {
                p.mode = ParticleMode.RETREAT;
                p.life = 1.0; // Dissipation Duration (shorter)
                // Drift backwards
                p.vel.set(
                    (Math.random() - 0.5) * 0.2, 
                    (Math.random() - 0.5) * 0.2, 
                    -3.0 - Math.random() * 2.0
                );
                p.rotVel.set(
                    Math.random(), 
                    Math.random(), 
                    Math.random()
                );
                // Ensure scale starts at current (1.0) and fades out
                p.scale = 1.0; 
            }

            // --- Death Conditions ---
            
            // If life runs out (and we didn't just reset it for retreat)
            if (p.life <= 0) {
                 p.active = false;
                 continue;
            }

            // Falling off screen check
            if (p.mode === ParticleMode.FALLING && p.pos.y < -viewport.height/2 - 4) {
                p.active = false;
                continue;
            }

            const time = state.clock.elapsedTime + p.phaseOffset;

            // --- Behavior per Mode ---
            if (p.mode === ParticleMode.FALLING) {
                // Modified Falling Physics (Faster)
                p.vel.y -= 6.0 * delta; // Increased gravity from 1.5 to 6.0
                p.vel.y = Math.max(p.vel.y, -8.0); // Increased max fall speed from -1.2 to -8.0
                p.vel.x *= 0.95;
                p.vel.z *= 0.95;

                const flutterStrength = 2.0 * delta;
                p.vel.x += Math.sin(time * p.flutterSpeed) * flutterStrength;
                p.vel.z += Math.cos(time * p.flutterSpeed * 0.7) * flutterStrength;
                
                p.rotVel.multiplyScalar(0.98);
                p.rotVel.x += p.vel.z * delta * 2;
                p.rotVel.z -= p.vel.x * delta * 2;

                p.pos.addScaledVector(p.vel, delta);

            } else if (p.mode === ParticleMode.TRAIL) {
                // Hovering / Slight Bobbing
                p.pos.y += Math.sin(time * 3) * 0.005;
                // Slowly align to face camera
                p.rot.x *= 0.95;
                p.rot.y *= 0.95;
                // Drift slightly
                p.pos.x += Math.sin(time) * 0.01;

            } else if (p.mode === ParticleMode.RETREAT) {
                // Drifting backward and shrinking
                p.pos.addScaledVector(p.vel, delta);
                p.rot.x += p.rotVel.x * delta;
                p.rot.y += p.rotVel.y * delta;
                
                // Shrink based on remaining life (1.0s -> 0s)
                p.scale = Math.max(0, p.life / 1.0);
                
            } else if (p.mode === ParticleMode.SCATTER) {
                // Exploding / Dissolving
                p.vel.multiplyScalar(0.95); // Drag
                p.pos.addScaledVector(p.vel, delta);
                
                p.rot.x += p.rotVel.x * delta;
                p.rot.y += p.rotVel.y * delta;
                
                // Rapidly shrink
                p.scale -= delta * 3.0;
                if (p.scale <= 0) p.active = false;
            }

            // Apply Rotation
            if (p.mode === ParticleMode.FALLING) {
                p.rot.x += p.rotVel.x * delta;
                p.rot.y += p.rotVel.y * delta;
                p.rot.z += p.rotVel.z * delta;
            }

            // Update Matrix
            dummy.position.copy(p.pos);
            dummy.rotation.copy(p.rot);
            
            // Apply scale (without old 0.6 multiplier, using geometry directly)
            dummy.scale.setScalar(p.scale); 
            
            dummy.updateMatrix();
            
            const mesh = meshes[p.variant];
            if (mesh) {
                mesh.setMatrixAt(indices[p.variant], dummy.matrix);
                indices[p.variant]++;
            }
        }
    }

    meshes.forEach((mesh, i) => {
        if (mesh) {
            mesh.count = indices[i];
            mesh.instanceMatrix.needsUpdate = true;
        }
    });
  });

  function spawnParticle(p: any, x: number, y: number, mode: ParticleMode) {
      p.active = true;
      p.variant = Math.floor(Math.random() * 5);
      p.mode = mode;
      p.scale = 1.0;
      
      p.pos.set(x, y, 0);
      
      if (mode === ParticleMode.FALLING) {
          p.life = 6.0;
          p.pos.x += (Math.random() - 0.5) * 0.5;
          p.pos.y += (Math.random() - 0.5) * 0.2;
          
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.0 + Math.random();
          p.vel.set(
              Math.cos(angle) * speed,
              Math.sin(angle) * speed * 0.5 + 2.0, 
              (Math.random() * 2)
          );
          p.rot.set(Math.random(), Math.random(), Math.random());
          p.rotVel.set(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5);

      } else if (mode === ParticleMode.TRAIL) {
          p.life = 1.0; // Shortened stay time (1.0s)
          p.vel.set(0,0,0);
          p.rot.set(0, 0, (Math.random() - 0.5) * 0.2); // Slight tilt
          p.rotVel.set(0,0,0);
      }
  }

  return (
    <>
      {[0, 1, 2, 3, 4].map((idx) => (
        <instancedMesh 
            key={idx}
            ref={el => meshRefs.current[idx] = el} 
            args={[geometry, undefined, MAX_TALISMANS]}
        >
          <meshStandardMaterial 
            map={textures[idx]} 
            transparent 
            side={THREE.DoubleSide}
            roughness={0.6}
            metalness={0.1}
            alphaTest={0.5}
          />
        </instancedMesh>
      ))}
    </>
  );
};

export default TalismanSystem;