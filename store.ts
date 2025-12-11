
import { create } from 'zustand';
import { AppState, ArrayStyle, Vector3, HandData, ElementType } from './types';

export const useStore = create<AppState>((set) => ({
  hands: [],
  isHandDetected: false,
  handPosition: { x: 0, y: 0, z: 0 },
  handVelocity: 0, 
  
  isGestureActive: false,
  isPalmOpen: false,
  isDualCombo: false,
  isTriangle: false,
  isClasped: false,
  is3DMode: false,
  isRadiating: false,
  
  gestureDuration: 0,
  pushTrigger: 0,
  explosionData: null,
  activeElement: ElementType.NONE,
  
  arrayStyle: ArrayStyle.TAOIST,
  particleDensity: 1.0,
  glowIntensity: 1.5,
  isMuted: false,

  setHands: (hands: HandData[]) => set((state) => {
      const isHandDetected = hands.length > 0;
      
      // Determine primary position
      let pos = { x: 0, y: 0, z: 0 };
      
      if ((state.isTriangle || state.is3DMode || state.isDualCombo) && hands.length === 2) {
          pos = {
              x: (hands[0].position.x + hands[1].position.x) / 2,
              y: (hands[0].position.y + hands[1].position.y) / 2,
              z: (hands[0].position.z + hands[1].position.z) / 2,
          };
      } else if (hands.length > 0) {
          pos = hands[0].position;
      }

      const isDualCombo = hands.length === 2 && hands[0].isPinch && hands[1].isPinch;
      const isAnyPinch = hands.some(h => h.isPinch);
      const isAnyPalm = hands.some(h => h.isPalm);
      
      // Falling edge detection for Pinch (Explosion)
      if (state.isGestureActive && !isAnyPinch) {
          let color = '#ffaa00';
          if (state.arrayStyle === ArrayStyle.CYBER) color = '#00ffff';
          if (state.arrayStyle === ArrayStyle.ANCIENT) color = '#ff3300';
          
          return {
              hands,
              isHandDetected,
              handPosition: pos,
              isGestureActive: isAnyPinch,
              isPalmOpen: isAnyPalm,
              isDualCombo,
              explosionData: {
                  position: { ...state.handPosition }, 
                  timestamp: Date.now(),
                  color
              }
          };
      }

      return { 
          hands,
          isHandDetected,
          handPosition: pos,
          isGestureActive: isAnyPinch,
          isPalmOpen: isAnyPalm,
          isDualCombo
      };
  }),

  setHandStatus: (detected: boolean, position: Vector3) => {},

  setGestureActive: (active: boolean) => set({ isGestureActive: active }),
  setPalmOpen: (open: boolean) => set({ isPalmOpen: open }),
  setTriangle: (active: boolean) => set({ isTriangle: active }),
  setClasped: (active: boolean) => set({ isClasped: active }),
  set3DMode: (active: boolean) => set({ is3DMode: active }),
  setRadiating: (active: boolean) => set({ isRadiating: active }),
  setActiveElement: (element: ElementType) => set({ activeElement: element }),
  
  triggerPush: () => set({ pushTrigger: Date.now() }),

  updateGestureDuration: (delta: number) => set((state) => ({ 
    gestureDuration: (state.isGestureActive || state.isTriangle || state.is3DMode) ? state.gestureDuration + delta : 0 
  })),

  resetGestureDuration: () => set({ gestureDuration: 0 }),
  
  setArrayStyle: (style: ArrayStyle) => set({ arrayStyle: style }),
  
  setSettings: (settings: Partial<AppState>) => set((state) => ({ ...state, ...settings })),
  setMuted: (muted: boolean) => set({ isMuted: muted }),
}));