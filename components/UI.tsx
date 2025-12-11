
import React from 'react';
import { useStore } from '../store';
import { ArrayStyle } from '../types';

const UI: React.FC = () => {
  const isGestureActive = useStore(state => state.isGestureActive);
  const gestureDuration = useStore(state => state.gestureDuration);
  const isHandDetected = useStore(state => state.isHandDetected);
  const arrayStyle = useStore(state => state.arrayStyle);
  const setArrayStyle = useStore(state => state.setArrayStyle);
  const setSettings = useStore(state => state.setSettings);
  const glowIntensity = useStore(state => state.glowIntensity);
  const isMuted = useStore(state => state.isMuted);
  const setMuted = useStore(state => state.setMuted);
  
  // Calculate progress for talisman spawn (1.5s threshold)
  const progress = Math.min((gestureDuration / 1.5) * 100, 100);
  
  return (
    <div className="absolute inset-0 pointer-events-none select-none">
      {/* Top Header */}
      <div className="absolute top-0 left-0 w-full p-6 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-start pointer-events-auto">
        <div>
          <h1 className="text-3xl font-bold text-amber-500 font-serif tracking-wider" style={{ fontFamily: '"Cinzel", serif' }}>
            MYSTIC SUMMONER
          </h1>
          <p className="text-xs text-amber-200/60 mt-1 uppercase tracking-widest">
            Gesture Recognition Interface v1.0
          </p>
        </div>

        {/* Settings Panel */}
        <div className="bg-neutral-900/80 backdrop-blur-md border border-amber-900/30 p-4 rounded-lg max-w-xs text-sm text-amber-100">
          <h3 className="text-amber-500 font-bold mb-3 border-b border-amber-800 pb-1">Grimoire Settings</h3>
          
          <div className="space-y-3">
             <div className="flex justify-between items-center">
                 <label className="text-xs text-gray-400">Audio</label>
                 <button 
                    onClick={() => setMuted(!isMuted)}
                    className={`px-3 py-1 text-xs rounded border ${!isMuted ? 'bg-amber-900/50 border-amber-500 text-amber-200' : 'bg-gray-800 border-gray-600 text-gray-400'}`}
                 >
                    {isMuted ? 'UNMUTE' : 'MUTE'}
                 </button>
             </div>

             <div>
                <label className="block text-xs text-gray-400 mb-1">Array Style</label>
                <div className="flex gap-2">
                   {Object.values(ArrayStyle).map(style => (
                     <button
                       key={style}
                       onClick={() => setArrayStyle(style)}
                       className={`px-2 py-1 text-xs rounded border ${
                         arrayStyle === style 
                         ? 'bg-amber-700 border-amber-500 text-white' 
                         : 'bg-black/40 border-gray-700 text-gray-400 hover:bg-amber-900/40'
                       }`}
                     >
                       {style}
                     </button>
                   ))}
                </div>
             </div>

             <div>
                <label className="block text-xs text-gray-400 mb-1">Etheric Glow Intensity</label>
                <input 
                  type="range" 
                  min="0" 
                  max="3" 
                  step="0.1" 
                  value={glowIntensity}
                  onChange={(e) => setSettings({ glowIntensity: parseFloat(e.target.value) })}
                  className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
             </div>
          </div>
        </div>
      </div>

      {/* Center Feedback */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center w-full">
         {!isHandDetected && (
            <div className="inline-block text-cyan-500/50 text-xl animate-pulse font-mono border border-cyan-900/50 p-4 rounded bg-black/40 backdrop-blur-sm">
               [ WAITING FOR HAND INPUT ]
               <div className="text-xs mt-2 text-cyan-700">Please allow camera access</div>
            </div>
         )}
      </div>

      {/* Charge Meter (Standard) */}
      {isGestureActive && (
        <div className="absolute top-2/3 left-1/2 transform -translate-x-1/2 w-64 h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-600">
           <div 
             className="h-full bg-gradient-to-r from-amber-700 via-yellow-500 to-white shadow-[0_0_10px_#fbbf24] transition-all duration-75 ease-linear"
             style={{ width: `${progress}%` }}
           />
        </div>
      )}
      
    </div>
  );
};

export default UI;