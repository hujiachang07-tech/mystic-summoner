
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  id: number;
  position: Vector3;
  velocity: number;
  isPinch: boolean;
  isPalm: boolean;
}

export interface ExplosionData {
  position: Vector3;
  timestamp: number;
  color: string;
}

export enum ArrayStyle {
  TAOIST = 'TAOIST',
  CYBER = 'CYBER',
  ANCIENT = 'ANCIENT'
}

export enum ElementType {
  NONE = 'NONE',
  FIRE = 'FIRE',
  WATER = 'WATER',
  METAL = 'METAL',
  WOOD = 'WOOD',
  EARTH = 'EARTH'
}

export interface AppState {
  // Hand State
  hands: HandData[];
  isHandDetected: boolean;
  handPosition: Vector3; // Primary cursor position (or midpoint)
  handVelocity: number;
  
  // Gestures
  isGestureActive: boolean; // Pinch active on at least one hand
  isPalmOpen: boolean; 
  isDualCombo: boolean; // Both hands pinching
  isTriangle: boolean; // Triangle gesture active
  isClasped: boolean; // Hands clasped together (Namaste)
  is3DMode: boolean; // 3D Array active
  isRadiating: boolean; // Thumb, Index, Pinky extended
  
  gestureDuration: number; 
  
  // Events
  pushTrigger: number; 
  explosionData: ExplosionData | null;
  activeElement: ElementType;

  // Settings
  arrayStyle: ArrayStyle;
  particleDensity: number;
  glowIntensity: number;
  isMuted: boolean;
  
  // Actions
  setHands: (hands: HandData[]) => void;
  setHandStatus: (detected: boolean, position: Vector3, velocity?: number) => void; 
  setGestureActive: (active: boolean) => void;
  setPalmOpen: (open: boolean) => void;
  setTriangle: (active: boolean) => void;
  setClasped: (active: boolean) => void;
  set3DMode: (active: boolean) => void;
  setRadiating: (active: boolean) => void;
  setActiveElement: (element: ElementType) => void;
  
  triggerPush: () => void;
  
  updateGestureDuration: (delta: number) => void;
  resetGestureDuration: () => void;
  setArrayStyle: (style: ArrayStyle) => void;
  setSettings: (settings: Partial<AppState>) => void;
  setMuted: (muted: boolean) => void;
}

export const TALISMAN_TEXTURE_TEXTS = [
  "招财",       // Wealth
  "辟邪",       // Ward off evil
  "来福",       // Fortune
  "急急如律令", // Urgent command
  "紫气东来",   // Purple Qi from the East
];