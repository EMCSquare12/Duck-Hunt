import React, { useMemo } from 'react';

const Environment: React.FC = () => {
  const grass = useMemo(() => 
    Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      position: [(Math.random() - 0.5) * 40, -1.8, (Math.random() - 0.5) * 40] as [number, number, number],
    })), []);

  const trees = useMemo(() => 
    Array.from({ length: 10 }).map((_, i) => ({
      id: i,
      position: [(Math.random() - 0.5) * 30, -2, (Math.random() - 0.5) * 30] as [number, number, number],
    })), []);

  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#5d8a33" />
      </mesh>

      {/* Grass Voxels */}
      {grass.map((g) => (
        <mesh key={g.id} position={g.position}>
          <boxGeometry args={[0.5, 0.4, 0.5]} />
          <meshStandardMaterial color="#4a7c44" />
        </mesh>
      ))}

      {/* Trees */}
      {trees.map((t) => (
        <group key={t.id} position={t.position}>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.5, 2, 0.5]} />
            <meshStandardMaterial color="#5c4033" />
          </mesh>
          <mesh position={[0, 2.5, 0]}>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial color="#2d5a27" />
          </mesh>
        </group>
      ))}

      {/* Sky */}
      <color attach="background" args={["#87ceeb"]} />
      <fog attach="fog" args={["#87ceeb", 30, 100]} />
    </group>
  );
};

export default React.memo(Environment);
