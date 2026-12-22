import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations, Html } from '@react-three/drei';
import * as THREE from 'three';
import { CUSTOMER_CHARACTER_CONFIG } from './assetConfig';
import { prefersReducedMotion } from '../../utils/webgl';

useGLTF.preload(CUSTOMER_CHARACTER_CONFIG.MODEL_URL);

export default function CustomerCharacter({
  animationState = 'idle',
  targetPosition = [-1.15, 0, 1.55],
  targetRotationY = 0.35,
  speechText = '',
  moodLabel = '',
}) {
  const groupRef = useRef();
  const { scene, animations } = useGLTF(CUSTOMER_CHARACTER_CONFIG.MODEL_URL);
  const { actions } = useAnimations(animations, groupRef);
  const activeActionRef = useRef(null);
  const desiredPos = useRef(new THREE.Vector3(...targetPosition));

  useEffect(() => {
    desiredPos.current.set(targetPosition[0], targetPosition[1], targetPosition[2]);
  }, [targetPosition]);

  // Enable shadows on loaded GLB meshes
  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [scene]);

  // Smoothly cross-fade GLB AnimationClips via AnimationMixer (useAnimations)
  useEffect(() => {
    if (!actions) return;
    const clipName =
      CUSTOMER_CHARACTER_CONFIG.CLIP_MAP[animationState] ||
      CUSTOMER_CHARACTER_CONFIG.CLIP_MAP.idle;
    const nextAction = actions[clipName] || actions.Idle || Object.values(actions)[0];
    if (!nextAction) return;

    if (activeActionRef.current && activeActionRef.current !== nextAction) {
      activeActionRef.current.fadeOut(0.25);
    }
    nextAction.reset().fadeIn(0.25).play();
    activeActionRef.current = nextAction;
  }, [animationState, actions]);

  // Smooth walking translation & turning rotation
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const reduced = prefersReducedMotion();
    const posAlpha = reduced ? 1 : Math.min(1, delta * 3.0);
    groupRef.current.position.lerp(desiredPos.current, posAlpha);

    // Smooth angle lerp
    const curY = groupRef.current.rotation.y;
    const diff = Math.atan2(Math.sin(targetRotationY - curY), Math.cos(targetRotationY - curY));
    groupRef.current.rotation.y = reduced ? targetRotationY : curY + diff * Math.min(1, delta * 5.0);
  });

  return (
    <group ref={groupRef} position={[-3.2, 0, 2.15]} rotation={[0, 0.9, 0]}>
      <primitive object={scene} scale={CUSTOMER_CHARACTER_CONFIG.SCALE} />

      {/* Ground contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} />
      </mesh>

      {/* Expressive Speech Bubble anchored above character */}
      {speechText && (
        <Html position={[0, 2.18, 0]} center distanceFactor={6.5} zIndexRange={[20, 0]}>
          <div className="pointer-events-none w-56 sm:w-64 rounded-2xl bg-[#181B24]/95 border border-[#F5B942]/60 px-3.5 py-2.5 shadow-cine-card backdrop-blur-md text-center">
            {moodLabel && (
              <span className="inline-block px-2 py-0.5 mb-1 rounded-full bg-[#D71935]/25 text-[#F5B942] text-[10px] font-bold uppercase tracking-wider">
                {moodLabel}
              </span>
            )}
            <p className="text-xs text-white leading-snug font-medium">{speechText}</p>
            <div className="w-2.5 h-2.5 bg-[#181B24] border-r border-b border-[#F5B942]/60 rotate-45 mx-auto -mb-4 mt-1.5" />
          </div>
        </Html>
      )}
    </group>
  );
}
