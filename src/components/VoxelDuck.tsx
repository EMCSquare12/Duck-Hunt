import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface VoxelDuckProps {
  position: [number, number, number];
  velocity: [number, number, number];
  isHit: boolean;
}

const VoxelDuck: React.FC<VoxelDuckProps> = ({ position, velocity, isHit }) => {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (group.current) {
      if (isHit) {
        group.current.rotation.x += 0.2;
      } else {
        // Face the direction of travel
        // The duck naturally faces +Z. We want it to face the direction of velocity.
        // Since it's mostly X-Y movement, we rotate around Y.
        const angle = Math.atan2(velocity[0], velocity[2]);
        group.current.rotation.y = angle;

        // Flapping wings animation
        const wingL = group.current.getObjectByName('wingL');
        const wingR = group.current.getObjectByName('wingR');
        if (wingL && wingR) {
          const flap = Math.sin(state.clock.elapsedTime * 15) * 0.5;
          wingL.rotation.z = flap;
          wingR.rotation.z = -flap;
        }
      }
    }
  });

  return (
    <group ref={group} position={position}>
      {/* Body */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.8, 0.6, 1]} />
        <meshStandardMaterial color="#4a7c44" /> {/* Green head/body */}
      </mesh>
      
      {/* Head */}
      <mesh position={[0, 0.4, 0.4]}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#4a7c44" />
      </mesh>

      {/* Bill */}
      <mesh position={[0, 0.35, 0.7]}>
        <boxGeometry args={[0.4, 0.15, 0.4]} />
        <meshStandardMaterial color="#ffa500" />
      </mesh>

      {/* Wings */}
      <mesh name="wingL" position={[-0.5, 0, 0]}>
        <boxGeometry args={[0.1, 0.4, 0.6]} />
        <meshStandardMaterial color="#4a7c44" />
      </mesh>
      <mesh name="wingR" position={[0.5, 0, 0]}>
        <boxGeometry args={[0.1, 0.4, 0.6]} />
        <meshStandardMaterial color="#4a7c44" />
      </mesh>

      {/* Eyes */}
      <mesh position={[0.15, 0.5, 0.6]}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial color="black" />
      </mesh>
      <mesh position={[-0.15, 0.5, 0.6]}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial color="black" />
      </mesh>
    </group>
  );
};

export default VoxelDuck;
