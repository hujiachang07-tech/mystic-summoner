
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import MagicCircle from './MagicCircle';
import TalismanSystem from './TalismanSystem';
import ParticleEffects from './ParticleEffects';
import AudioController from './AudioController';
import { useStore } from '../store';

// A component to handle global loop logic that isn't specific to one object
const LogicLoop = () => {
    const updateGestureDuration = useStore(state => state.updateGestureDuration);
    
    // Using a simple useFrame without attaching to view to update global store
    React.useEffect(() => {
        let lastTime = performance.now();
        const loop = (time: number) => {
            const delta = (time - lastTime) / 1000;
            lastTime = time;
            updateGestureDuration(delta);
            requestAnimationFrame(loop);
        }
        const id = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(id);
    }, [updateGestureDuration]);

    return null;
}

const Experience: React.FC = () => {
  const glowIntensity = useStore(state => state.glowIntensity);

  return (
    <div className="w-full h-full">
      <AudioController />
      <Canvas
        camera={{ position: [0, 0, 5], fov: 60 }}
        dpr={[1, 2]} 
        gl={{ antialias: false, alpha: true, stencil: false, depth: true }}
      >
        {/* Transparent background for AR feel */}
        
        {/* Scene Logic */}
        <LogicLoop />

        {/* Lights */}
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 5]} intensity={0.5} />

        {/* Objects */}
        <Suspense fallback={null}>
          <MagicCircle />
          <TalismanSystem />
          <ParticleEffects />
        </Suspense>

        {/* Post Processing */}
        <EffectComposer disableNormalPass>
           <Bloom 
             luminanceThreshold={0.2} 
             mipmapBlur 
             intensity={glowIntensity} 
             radius={0.6}
           />
           <Noise opacity={0.05} />
           <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>

      </Canvas>
    </div>
  );
};

export default Experience;