import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Animated concession staff member behind the counter who waves when an order is ready.
 */
export default function StaffCharacter({ isPreparing = false, isCelebrating = false }) {
  const groupRef = useRef();
  const rightArmRef = useRef();
  const headRef = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 2.2) * 0.025;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.1) * 0.14;
    }
    if (rightArmRef.current) {
      if (isCelebrating || isPreparing) {
        rightArmRef.current.rotation.z = -1.9 + Math.sin(t * 9) * 0.35;
      } else {
        rightArmRef.current.rotation.z = -0.2 + Math.sin(t * 2) * 0.06;
      }
    }
  });

  return (
    <group ref={groupRef} position={[1.45, 0, -1.35]} rotation={[0, 0.1, 0]}>
      {/* Torso (Staff Crimson Vest) */}
      <mesh position={[0, 1.18, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.21, 0.56, 16]} />
        <meshStandardMaterial color="#1B2130" roughness={0.5} />
      </mesh>
      {/* Gold Bowtie */}
      <mesh position={[0, 1.4, 0.22]}>
        <boxGeometry args={[0.14, 0.05, 0.04]} />
        <meshStandardMaterial color="#F5B942" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[0, 1.66, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.22, 20, 20]} />
          <meshStandardMaterial color="#E6B08A" roughness={0.55} />
        </mesh>
        {/* Visor Cap */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.22, 0.23, 0.1, 16]} />
          <meshStandardMaterial color="#D71935" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.13, 0.16]}>
          <boxGeometry args={[0.28, 0.03, 0.18]} />
          <meshStandardMaterial color="#F5B942" roughness={0.4} />
        </mesh>
        {/* Eyes */}
        <mesh position={[-0.075, 0.03, 0.19]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshStandardMaterial color="#11131A" />
        </mesh>
        <mesh position={[0.075, 0.03, 0.19]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshStandardMaterial color="#11131A" />
        </mesh>
      </group>

      {/* Left Arm */}
      <mesh position={[-0.29, 1.18, 0]} rotation={[0, 0, 0.18]}>
        <capsuleGeometry args={[0.06, 0.34, 6, 10]} />
        <meshStandardMaterial color="#D71935" roughness={0.5} />
      </mesh>

      {/* Right Arm (Animated Serve/Wave) */}
      <group ref={rightArmRef} position={[0.29, 1.38, 0]}>
        <mesh position={[0, -0.18, 0]}>
          <capsuleGeometry args={[0.06, 0.34, 6, 10]} />
          <meshStandardMaterial color="#D71935" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
