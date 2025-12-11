import React from 'react';
import Experience from './components/Experience';
import UI from './components/UI';
import HandInput from './components/HandInput';

const App: React.FC = () => {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* 1. Background Vision Layer (Camera) */}
      <div className="absolute inset-0 z-0">
        <HandInput />
      </div>

      {/* 2. 3D Scene Layer (Transparent Overlay) */}
      <div className="absolute inset-0 z-10 pointer-events-none">
         {/* Experience handles pointer events internally on canvas if needed, but usually we want pass-through unless interacting with 3D objects. 
             However, since R3F canvas captures events, we remove pointer-events-none from wrapper or handle inside. 
             Given it's a gesture app, we don't click on 3D objects, so pointer-events-none on wrapper is fine, 
             BUT usually R3F needs events. Let's keep events enabled for potential future expansion. */}
      </div>
      <div className="absolute inset-0 z-10">
        <Experience />
      </div>

      {/* 3. UI Overlay Layer */}
      <div className="absolute inset-0 z-20 pointer-events-none">
        <UI />
      </div>
    </div>
  );
};

export default App;