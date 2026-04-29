import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Text } from '@react-three/drei';
import * as THREE from 'three';
import VoxelDuck from './VoxelDuck';
import Environment from './Environment';
import { DuckData, GameState } from '../types';

interface GameProps {
  crosshair: { x: number; y: number };
  isShooting: boolean;
  lastHandTime: number;
}

const GameContent: React.FC<GameProps & { isStarted: boolean; onScore: (points: number) => void }> = ({ crosshair, isShooting, isStarted, onScore }) => {
  const { camera } = useThree();
  const lastShootRef = useRef(false);
  const [flash, setFlash] = useState(0);
  const [ducks, setDucks] = useState<DuckData[]>([]);
  const ducksRef = useRef<DuckData[]>([]);

  // Spawn ducks
  useEffect(() => {
    if (!isStarted) return;

    const interval = setInterval(() => {
      const id = Date.now();
      const side = Math.random() > 0.5 ? 1 : -1;
      const newDuck: DuckData = {
        id,
        position: [side * 15, -1, -15], // Start low (near ground)
        velocity: [
          -side * (Math.random() * 0.15 + 0.1), // Sideways velocity
          Math.random() * 0.08 + 0.05, // Upwards velocity
          0
        ],
        isHit: false,
      };

      ducksRef.current = [...ducksRef.current, newDuck].slice(-15);
      setDucks([...ducksRef.current]);
    }, 1500);

    return () => clearInterval(interval);
  }, [isStarted]);

  // Handle shooting logic
  useEffect(() => {
    if (isShooting && !lastShootRef.current && isStarted) {
      setFlash(1);
      
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2(
        (crosshair.x * 2) - 1,
        -(crosshair.y * 2) + 1
      );
      
      raycaster.setFromCamera(mouse, camera);
      
      let hitCount = 0;
      ducksRef.current = ducksRef.current.map(duck => {
        if (duck.isHit) return duck;
        
        const duckPos = new THREE.Vector3(...duck.position);
        const dist = raycaster.ray.distanceToPoint(duckPos);
        
        if (dist < 1.8) {
          hitCount++;
          return { ...duck, isHit: true, hitTime: Date.now() };
        }
        return duck;
      });

      if (hitCount > 0) {
        onScore(hitCount * 100);
        setDucks([...ducksRef.current]);
      }
    }
    lastShootRef.current = isShooting;
  }, [isShooting, crosshair, camera, isStarted, onScore]);

  useFrame((state, delta) => {
    if (flash > 0) {
      setFlash(prev => Math.max(0, prev - delta * 5));
    }

    if (isStarted) {
      let changed = false;
      ducksRef.current = ducksRef.current
        .map(duck => {
          changed = true;
          return {
            ...duck,
            position: [
              duck.position[0] + duck.velocity[0],
              duck.position[1] + (duck.isHit ? -0.3 : duck.velocity[1]),
              duck.position[2] + duck.velocity[2],
            ] as [number, number, number],
          };
        })
        .filter(duck => {
          if (duck.position[1] < -10) return false;
          if (Math.abs(duck.position[0]) > 25) return false;
          return true;
        });
      
      if (changed) {
        setDucks([...ducksRef.current]);
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} castShadow />
      
      <Environment />

      {ducks.map(duck => (
        <VoxelDuck key={duck.id} position={duck.position} velocity={duck.velocity} isHit={duck.isHit} />
      ))}

      {/* Flash effect */}
      {flash > 0 && (
        <mesh position={[0, 0, 5]}>
          <planeGeometry args={[100, 100]} />
          <meshBasicMaterial color="white" transparent opacity={flash * 0.4} depthTest={false} />
        </mesh>
      )}

      {/* Crosshair Visualizer - Moved closer to camera for better visibility */}
      <group position={[(crosshair.x * 16) - 8, -(crosshair.y * 12) + 6 + 1, 0]}>
        <mesh>
          <ringGeometry args={[0.4, 0.45, 32]} />
          <meshBasicMaterial color={isShooting ? "#ff0000" : "#ffffff"} depthTest={false} transparent opacity={0.8} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.05, 1.0, 0.01]} />
          <meshBasicMaterial color={isShooting ? "#ff0000" : "#ffffff"} depthTest={false} transparent opacity={0.8} />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]}>
          <boxGeometry args={[0.05, 1.0, 0.01]} />
          <meshBasicMaterial color={isShooting ? "#ff0000" : "#ffffff"} depthTest={false} transparent opacity={0.8} />
        </mesh>
      </group>
    </>
  );
};

const Game: React.FC<GameProps> = (props) => {
  const [score, setScore] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isMouseDown, setIsMouseDown] = useState(false);

  // Fallback to mouse if no hand detected for 1 second
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdate(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleScore = useCallback((points: number) => {
    setScore(prev => prev + points);
  }, []);

  const startGame = () => {
    setIsStarted(true);
    setScore(0);
  };

  // Use hand tracking if available, otherwise fallback to mouse
  const effectiveCrosshair = (Date.now() - props.lastHandTime < 1000) ? props.crosshair : mousePos;
  const effectiveIsShooting = (Date.now() - props.lastHandTime < 1000) ? props.isShooting : isMouseDown;

  return (
    <div 
      className="w-full h-screen bg-sky-400 relative cursor-crosshair"
      onMouseMove={(e) => {
        setMousePos({
          x: e.clientX / window.innerWidth,
          y: e.clientY / window.innerHeight
        });
      }}
      onMouseDown={() => setIsMouseDown(true)}
      onMouseUp={() => setIsMouseDown(false)}
    >
      <Canvas shadows gl={{ antialias: true }}>
        <PerspectiveCamera makeDefault position={[0, 2, 10]} fov={50} />
        <GameContent 
          crosshair={effectiveCrosshair} 
          isShooting={effectiveIsShooting} 
          isStarted={isStarted} 
          onScore={handleScore} 
          lastHandTime={props.lastHandTime}
        />
      </Canvas>
      
      {/* HUD Overlay */}
      <div className="absolute top-8 left-8 text-white font-mono drop-shadow-lg pointer-events-none select-none">
        <div className="bg-black/40 p-4 rounded border-2 border-white/20 backdrop-blur-sm flex items-center gap-6">
          <h1 className="text-2xl font-bold tracking-tighter border-r-2 border-white/20 pr-6">VOXEL DUCK HUNT</h1>
          <div className="flex flex-col">
            <span className="text-xs opacity-60 uppercase tracking-widest">Score</span>
            <span className="text-4xl font-black text-green-400 leading-none">{score}</span>
          </div>
          {(Date.now() - props.lastHandTime > 1000) && (
            <div className="ml-4 px-3 py-1 bg-yellow-500/20 border border-yellow-500/50 rounded animate-pulse">
              <p className="text-yellow-400 text-xs font-bold">⚠️ NO HAND DETECTED - MOUSE ACTIVE</p>
            </div>
          )}
        </div>
      </div>

      {/* Start Screen */}
      {!isStarted && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-10">
          <div className="bg-white p-12 rounded-3xl shadow-2xl text-center max-w-lg border-8 border-green-500">
            <h2 className="text-5xl font-black text-gray-900 mb-8 font-mono tracking-tighter">VOXEL DUCK HUNT</h2>
            
            <div className="grid grid-cols-2 gap-6 mb-10">
              <div className="bg-gray-100 p-6 rounded-2xl border-2 border-gray-200">
                <div className="text-4xl mb-3">✋</div>
                <h3 className="font-bold text-gray-900 uppercase text-sm mb-1">Aim</h3>
                <p className="text-gray-500 text-xs leading-tight">Open your palm to move the crosshair</p>
              </div>
              <div className="bg-gray-100 p-6 rounded-2xl border-2 border-gray-200">
                <div className="text-4xl mb-3">✊</div>
                <h3 className="font-bold text-gray-900 uppercase text-sm mb-1">Shoot</h3>
                <p className="text-gray-500 text-xs leading-tight">Close your fist to fire at the ducks</p>
              </div>
            </div>

            <p className="text-gray-600 mb-10 leading-relaxed font-medium">
              Make sure your camera is on and your hand is clearly visible!
            </p>
            
            <button
              onClick={startGame}
              className="bg-green-500 hover:bg-green-600 text-white font-black py-5 px-12 rounded-2xl text-3xl transition-all transform hover:scale-105 active:scale-95 shadow-[0_8px_0_rgb(21,128,61)] hover:shadow-[0_4px_0_rgb(21,128,61)] hover:translate-y-1 active:shadow-none active:translate-y-2 pointer-events-auto"
            >
              START HUNT
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Game;
