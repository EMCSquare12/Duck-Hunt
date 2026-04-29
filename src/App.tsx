import React, { useState, useCallback } from 'react';
import HandTracker from './components/HandTracker';
import Game from './components/Game';

export default function App() {
  const [handState, setHandState] = useState({ x: 0.5, y: 0.5, isClosed: false, lastUpdate: 0 });

  const handleHandUpdate = useCallback((x: number, y: number, isClosed: boolean) => {
    setHandState({ x, y, isClosed, lastUpdate: Date.now() });
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      <Game 
        crosshair={{ x: handState.x, y: handState.y }} 
        isShooting={handState.isClosed} 
        lastHandTime={handState.lastUpdate}
      />
      <HandTracker onUpdate={handleHandUpdate} />
      
      {/* Instructions Overlay */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 text-white/80 text-sm">
          Show your <span className="text-green-400 font-bold">palm</span> to the camera to start
        </div>
      </div>
    </div>
  );
}
