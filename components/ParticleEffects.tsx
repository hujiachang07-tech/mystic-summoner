
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { ArrayStyle } from '../types';
import { createDigitalRainTexture } from '../utils/textures';

const EXPLOSION_PARTICLE_COUNT = 1500;
const GATHERING_PARTICLE_COUNT = 600;
const RAIN_PARTICLE_COUNT = 1000;

// New Component for Radiating Lines
const RadiatingRays: React.FC = () => {
    const isRadiating = useStore(state => state.isRadiating);
    const handPosition = useStore(state => state.handPosition);
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const RAY_COUNT = 32;

    const geometry = useMemo(() => {
        // Long thin beam, anchored at bottom (y=0)
        const geo = new THREE.PlaneGeometry(0.06, 5.0);
        geo.translate(0, 2.5, 0); // Move pivot to bottom
        return geo;
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);

    useFrame((state, delta) => {
        if (!meshRef.current) return;
        
        const { width, height } = state.viewport;
        // Position at hand center
        meshRef.current.position.set(
            (handPosition.x * width) / 2,
            (handPosition.y * height) / 2,
            0
        );

        // Spin the whole group slowly
        meshRef.current.rotation.z += delta * 0.2;

        const time = state.clock.elapsedTime;
        
        for (let i = 0; i < RAY_COUNT; i++) {
            const angle = (i / RAY_COUNT) * Math.PI * 2;
            
            dummy.position.set(0,0,0);
            dummy.rotation.set(0, 0, angle);
            
            // Dynamic length/scale
            // If inactive, scale to 0. If active, pulse
            let targetScaleY = isRadiating ? 1.0 + Math.sin(time * 5 + i) * 0.2 : 0;
            let targetScaleX = isRadiating ? 1.0 : 0;

            dummy.scale.set(targetScaleX, targetScaleY, 1);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[geometry, undefined, RAY_COUNT]}>
            <meshBasicMaterial 
                color={0x00ffff} 
                transparent 
                opacity={0.6} 
                blending={THREE.AdditiveBlending} 
                side={THREE.DoubleSide}
                depthWrite={false}
            />
        </instancedMesh>
    );
}

const ParticleEffects: React.FC = () => {
  const explosionData = useStore(state => state.explosionData);
  const isGestureActive = useStore(state => state.isGestureActive);
  const handPosition = useStore(state => state.handPosition);
  const arrayStyle = useStore(state => state.arrayStyle);

  // --- Explosion System ---
  const explosionRef = useRef<THREE.Points>(null);
  const explosionParticles = useMemo(() => {
    return new Array(EXPLOSION_PARTICLE_COUNT).fill(0).map(() => ({
      pos: new THREE.Vector3(0,0,0),
      vel: new THREE.Vector3(0,0,0),
      life: 0,
      active: false,
      color: new THREE.Color(),
      maxLife: 1
    }));
  }, []);
  
  const explosionGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(EXPLOSION_PARTICLE_COUNT * 3);
    const colors = new Float32Array(EXPLOSION_PARTICLE_COUNT * 3);
    const sizes = new Float32Array(EXPLOSION_PARTICLE_COUNT);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  // --- Gathering System ---
  const gatheringRef = useRef<THREE.Points>(null);
  const gatheringParticles = useMemo(() => {
    return new Array(GATHERING_PARTICLE_COUNT).fill(0).map(() => ({
      pos: new THREE.Vector3(0,0,0),
      active: false,
      angle: 0,
      radius: 0,
      speed: 0,
      z: 0
    }));
  }, []);

  const gatheringGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(GATHERING_PARTICLE_COUNT * 3);
    const sizes = new Float32Array(GATHERING_PARTICLE_COUNT);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  // --- Digital Rain System (Cyber Mode) ---
  const rainRef = useRef<THREE.Points>(null);
  const rainTexture = useMemo(() => createDigitalRainTexture(), []);
  
  const rainParticles = useMemo(() => {
      return new Array(RAIN_PARTICLE_COUNT).fill(0).map(() => ({
          x: (Math.random() - 0.5) * 15, // Spread wide X
          y: (Math.random() - 0.5) * 10, // Spread Y
          speed: 1 + Math.random() * 3,
          offset: Math.random() // For texture UV flicker simulation
      }));
  }, []);

  const rainGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(RAIN_PARTICLE_COUNT * 3);
    // Use 'size' attribute to store opacity or scale
    const sizes = new Float32Array(RAIN_PARTICLE_COUNT);
    
    // Fill initial positions
    for(let i=0; i<RAIN_PARTICLE_COUNT; i++) {
        positions[i*3] = rainParticles[i].x;
        positions[i*3+1] = rainParticles[i].y;
        positions[i*3+2] = -4; // Background depth
        sizes[i] = Math.random() * 0.5 + 0.5;
    }
    
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, [rainParticles]);

  // --- Shockwave Mesh ---
  const shockwaveRef = useRef<THREE.Mesh>(null);

  // Main Loop
  useFrame((state, delta) => {
    const { width, height } = state.viewport;

    // --- Update Explosion ---
    if (explosionData && explosionRef.current) {
        const positions = explosionGeo.attributes.position.array as Float32Array;
        const colors = explosionGeo.attributes.color.array as Float32Array;
        const sizes = explosionGeo.attributes.size.array as Float32Array;

        // Check trigger
        if ((explosionRef.current as any).lastTimestamp !== explosionData.timestamp) {
            (explosionRef.current as any).lastTimestamp = explosionData.timestamp;
            
            const originX = (explosionData.position.x * width) / 2;
            const originY = (explosionData.position.y * height) / 2;
            const baseColor = new THREE.Color(explosionData.color);

            explosionParticles.forEach((p, i) => {
                p.active = true;
                p.maxLife = 1.0 + Math.random() * 0.8;
                p.life = p.maxLife;
                
                // Disc Distribution
                const r = (Math.random() * 0.5 + 0.5) * 3.5; 
                const theta = Math.random() * Math.PI * 2;
                
                const px = Math.cos(theta) * r;
                const py = Math.sin(theta) * r;
                
                p.pos.set(originX + px, originY + py, (Math.random() - 0.5) * 0.5);

                const expansionSpeed = 1.0 + Math.random() * 2.0;
                const spinSpeed = 4.0;
                
                const tx = -Math.sin(theta);
                const ty = Math.cos(theta);

                p.vel.set(
                    (Math.cos(theta) * expansionSpeed) + (tx * spinSpeed),
                    (Math.sin(theta) * expansionSpeed) + (ty * spinSpeed),
                    (Math.random() - 0.5) * 2.0
                );

                p.color.set(baseColor);
                p.color.offsetHSL(0, 0, (Math.random() - 0.5) * 0.3);
            });

            // Shockwave
            if (shockwaveRef.current) {
                shockwaveRef.current.position.set(originX, originY, 0);
                shockwaveRef.current.scale.set(1, 1, 1); // Start larger
                shockwaveRef.current.rotation.z = Math.random() * Math.PI;
                shockwaveRef.current.visible = true;
                (shockwaveRef.current.material as THREE.Material).opacity = 0.8;
                (shockwaveRef.current.material as THREE.MeshBasicMaterial).color.set(baseColor);
            }
        }

        // Physics
        let activeCount = 0;
        explosionParticles.forEach((p, i) => {
            if (p.active) {
                p.life -= delta;
                if (p.life <= 0) {
                    p.active = false;
                    sizes[i] = 0;
                } else {
                    p.vel.multiplyScalar(0.92); 
                    p.vel.y += delta * 0.5; 
                    p.pos.addScaledVector(p.vel, delta);
                    
                    positions[i*3] = p.pos.x;
                    positions[i*3+1] = p.pos.y;
                    positions[i*3+2] = p.pos.z;
                    
                    colors[i*3] = p.color.r;
                    colors[i*3+1] = p.color.g;
                    colors[i*3+2] = p.color.b;
                    
                    const lifeRatio = p.life / p.maxLife;
                    sizes[i] = lifeRatio * 0.4;
                    activeCount++;
                }
            } else {
                sizes[i] = 0;
            }
        });
        
        explosionGeo.attributes.position.needsUpdate = true;
        explosionGeo.attributes.color.needsUpdate = true;
        explosionGeo.attributes.size.needsUpdate = true;
    }

    // --- Update Shockwave ---
    if (shockwaveRef.current && shockwaveRef.current.visible) {
        const s = shockwaveRef.current.scale.x;
        const newScale = s + delta * 8;
        shockwaveRef.current.scale.setScalar(newScale);
        shockwaveRef.current.rotation.z += delta * 0.5;
        (shockwaveRef.current.material as THREE.Material).opacity -= delta * 1.5;
        if ((shockwaveRef.current.material as THREE.Material).opacity <= 0) {
            shockwaveRef.current.visible = false;
        }
    }

    // --- Update Gathering (Standard) or Rain (Cyber) ---
    
    // Toggle Visibility based on style
    if (gatheringRef.current) gatheringRef.current.visible = arrayStyle !== ArrayStyle.CYBER;
    if (rainRef.current) rainRef.current.visible = arrayStyle === ArrayStyle.CYBER;

    // 1. Gathering Logic (Only calculate if not Cyber)
    if (gatheringRef.current && arrayStyle !== ArrayStyle.CYBER) {
        const positions = gatheringGeo.attributes.position.array as Float32Array;
        const sizes = gatheringGeo.attributes.size.array as Float32Array;
        
        const targetX = (handPosition.x * width) / 2;
        const targetY = (handPosition.y * height) / 2;

        gatheringParticles.forEach((p, i) => {
            if (isGestureActive) {
                if (!p.active) {
                    p.active = true;
                    p.angle = Math.random() * Math.PI * 2;
                    p.radius = 2.5 + Math.random() * 1.5;
                    p.speed = 2.0 + Math.random() * 2;
                    p.z = (Math.random() - 0.5) * 1;
                }
                p.radius -= delta * p.speed;
                p.angle += delta * 3; 
                const px = targetX + Math.cos(p.angle) * p.radius;
                const py = targetY + Math.sin(p.angle) * p.radius;
                
                positions[i*3] = px;
                positions[i*3+1] = py;
                positions[i*3+2] = p.z;

                const dist = p.radius;
                if (dist < 0.2) sizes[i] = dist; 
                else sizes[i] = Math.min(0.15, (3.0 - dist) * 0.1);

                if (p.radius < 0.1) {
                    p.active = false;
                }
            } else {
                p.active = false;
                sizes[i] = 0;
            }
        });
        gatheringGeo.attributes.position.needsUpdate = true;
        gatheringGeo.attributes.size.needsUpdate = true;
    }

    // 2. Cyber Rain Logic (Only calculate if Cyber)
    if (rainRef.current && arrayStyle === ArrayStyle.CYBER) {
        const positions = rainGeo.attributes.position.array as Float32Array;
        
        rainParticles.forEach((p, i) => {
            // Fall
            let py = positions[i*3+1];
            py -= delta * p.speed;

            // Reset if below bottom
            if (py < -6) {
                py = 6; // Top of screenish
                p.speed = 1 + Math.random() * 3;
                positions[i*3] = (Math.random() - 0.5) * 15; // Random X
            }
            positions[i*3+1] = py;
        });
        rainGeo.attributes.position.needsUpdate = true;
    }

  });

  const particleMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
        pointTexture: { value: new THREE.TextureLoader().load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/sprites/spark1.png') }
    },
    vertexShader: `
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        gl_PointSize = size * ( 400.0 / -mvPosition.z );
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D pointTexture;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D( pointTexture, gl_PointCoord );
        if (tex.a < 0.1) discard;
        gl_FragColor = vec4( vColor, tex.a );
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }), []);

  const gatheringMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
        color: { value: new THREE.Color('#ffffff') }
    },
    vertexShader: `
      attribute float size;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        gl_PointSize = size * ( 300.0 / -mvPosition.z );
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      void main() {
        float r = distance(gl_PointCoord, vec2(0.5));
        if (r > 0.5) discard;
        float alpha = 0.5 * (1.0 - r*2.0);
        gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }), []);

  // Simple Digital Rain Shader
  const rainMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
        tex: { value: rainTexture },
        color: { value: new THREE.Color('#00ffcc') }
    },
    vertexShader: `
      attribute float size;
      varying float vAlpha;
      void main() {
        vAlpha = size; // Use size as random flicker/opacity offset
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        gl_PointSize = 24.0; 
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D tex;
      uniform vec3 color;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord;
        // Sample from texture 
        vec4 t = texture2D(tex, uv);
        
        // Simple flicker
        float opacity = t.r * (0.5 + 0.5 * sin(vAlpha * 10.0));
        
        if (opacity < 0.1) discard;
        gl_FragColor = vec4(color, opacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }), [rainTexture]);

  return (
    <>
      <points ref={explosionRef} geometry={explosionGeo} material={particleMaterial} />
      <points ref={gatheringRef} geometry={gatheringGeo} material={gatheringMaterial} />
      <points ref={rainRef} geometry={rainGeo} material={rainMaterial} />
      <RadiatingRays />
      
      {/* Shockwave Ring */}
      <mesh ref={shockwaveRef} visible={false}>
         <ringGeometry args={[2.0, 2.5, 64]} /> 
         <meshBasicMaterial transparent color="#ffaa00" side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
};

export default ParticleEffects;
