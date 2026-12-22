import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PICKUP_POS = [2.45, 1.04, -0.25];

function PopcornPrep({ progress }) {
  const bucketRef = useRef();
  const kernels = Array.from({ length: 10 }, (_, i) => i);

  useFrame(() => {
    if (!bucketRef.current) return;
    // Station at x=-2.35, z=-0.55 -> slide to pickup x=2.45, z=-0.25
    const slideT = THREE.MathUtils.clamp((progress - 0.68) / 0.32, 0, 1);
    const ease = 1 - Math.pow(1 - slideT, 3);
    bucketRef.current.position.x = THREE.MathUtils.lerp(-2.35, PICKUP_POS[0], ease);
    bucketRef.current.position.z = THREE.MathUtils.lerp(-0.52, PICKUP_POS[2], ease);
    bucketRef.current.position.y = 1.04 + Math.sin(slideT * Math.PI) * 0.08;
  });

  const fillScale = THREE.MathUtils.clamp((progress - 0.2) / 0.45, 0.05, 1);

  return (
    <group>
      {/* Popping Kernels in Machine */}
      {progress < 0.7 &&
        kernels.map((k) => {
          const hop = Math.abs(Math.sin(progress * Math.PI * 8 + k * 0.9)) * 0.28;
          const angle = k * 0.65;
          return (
            <mesh
              key={k}
              position={[
                -2.35 + Math.cos(angle) * 0.14,
                1.38 + hop,
                -0.65 + Math.sin(angle) * 0.12,
              ]}
            >
              <dodecahedronGeometry args={[0.04, 0]} />
              <meshStandardMaterial color={progress > 0.25 ? '#FDE68A' : '#F5B942'} />
            </mesh>
          );
        })}

      {/* Striped Popcorn Bucket moving to Pickup */}
      <group ref={bucketRef} position={[-2.35, 1.04, -0.52]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.12, 0.32, 16]} />
          <meshStandardMaterial color="#D71935" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.174, 0.124, 0.1, 16]} />
          <meshStandardMaterial color="#FFF8E7" roughness={0.5} />
        </mesh>
        {/* Popcorn Pile filling up */}
        <group scale={[1, fillScale, 1]} position={[0, 0.32, 0]}>
          <mesh position={[0, 0.03, 0]}>
            <sphereGeometry args={[0.15, 12, 12]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.7} />
          </mesh>
          <mesh position={[-0.07, 0.07, 0.04]}>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#FEF3C7" />
          </mesh>
          <mesh position={[0.07, 0.06, -0.03]}>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#FCD34D" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function BeveragePrep({ progress, accentColor = '#D71935' }) {
  const cupRef = useRef();

  useFrame(() => {
    if (!cupRef.current) return;
    const slideT = THREE.MathUtils.clamp((progress - 0.72) / 0.28, 0, 1);
    const ease = 1 - Math.pow(1 - slideT, 3);
    cupRef.current.position.x = THREE.MathUtils.lerp(-0.95, PICKUP_POS[0] - 0.3, ease);
    cupRef.current.position.z = THREE.MathUtils.lerp(-0.52, PICKUP_POS[2] + 0.12, ease);
  });

  const pourActive = progress > 0.12 && progress < 0.56;
  const liquidLevel = THREE.MathUtils.clamp((progress - 0.15) / 0.42, 0.05, 1);
  const iceDrop = THREE.MathUtils.clamp((progress - 0.52) / 0.15, 0, 1);
  const lidPlaced = progress > 0.65;

  return (
    <group>
      {/* Pouring Stream */}
      {pourActive && (
        <mesh position={[-0.95, 1.44, -0.52]}>
          <cylinderGeometry args={[0.018, 0.022, 0.48, 8]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.4} />
        </mesh>
      )}

      <group ref={cupRef} position={[-0.95, 1.04, -0.52]}>
        {/* Outer Cup */}
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.09, 0.34, 16]} />
          <meshStandardMaterial color="#E5E7EB" transparent opacity={0.45} roughness={0.2} />
        </mesh>
        {/* Rising Liquid */}
        <mesh position={[0, 0.02 + liquidLevel * 0.14, 0]} scale={[1, liquidLevel, 1]}>
          <cylinderGeometry args={[0.105, 0.082, 0.28, 16]} />
          <meshStandardMaterial color={accentColor} roughness={0.2} />
        </mesh>
        {/* Dropping Ice Cubes */}
        {progress > 0.5 && (
          <group position={[0, THREE.MathUtils.lerp(0.55, 0.28, iceDrop), 0]}>
            <mesh position={[-0.03, 0, 0.02]} rotation={[0.4, 0.2, 0.3]}>
              <boxGeometry args={[0.045, 0.045, 0.045]} />
              <meshStandardMaterial color="#E0F2FE" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0.035, 0.02, -0.02]} rotation={[0.1, 0.5, 0.2]}>
              <boxGeometry args={[0.045, 0.045, 0.045]} />
              <meshStandardMaterial color="#BAE6FD" transparent opacity={0.85} />
            </mesh>
          </group>
        )}
        {/* Lid & Straw */}
        {lidPlaced && (
          <group position={[0, 0.34, 0]}>
            <mesh>
              <cylinderGeometry args={[0.125, 0.125, 0.03, 16]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0.02, 0.09, 0]} rotation={[0, 0, -0.15]}>
              <cylinderGeometry args={[0.01, 0.01, 0.2, 8]} />
              <meshStandardMaterial color="#F5B942" />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

function PizzaPrep({ progress }) {
  const pizzaRef = useRef();
  const boxLidRef = useRef();

  useFrame(() => {
    if (!pizzaRef.current) return;
    // 0-0.3: prep at x=0.45, z=-0.5; 0.3-0.65: slide into oven z=-1.35 and out; 0.65-1.0: move to pickup
    if (progress < 0.3) {
      pizzaRef.current.position.set(0.45, 1.05, -0.5);
    } else if (progress < 0.65) {
      const ovenCycle = Math.sin(((progress - 0.3) / 0.35) * Math.PI);
      pizzaRef.current.position.set(0.45, 1.08, -0.5 - ovenCycle * 0.85);
    } else {
      const slideT = THREE.MathUtils.clamp((progress - 0.68) / 0.32, 0, 1);
      const ease = 1 - Math.pow(1 - slideT, 3);
      pizzaRef.current.position.set(
        THREE.MathUtils.lerp(0.45, PICKUP_POS[0], ease),
        1.05,
        THREE.MathUtils.lerp(-0.5, PICKUP_POS[2] - 0.18, ease)
      );
    }

    if (boxLidRef.current) {
      const closeT = THREE.MathUtils.clamp((progress - 0.66) / 0.18, 0, 1);
      boxLidRef.current.rotation.x = THREE.MathUtils.lerp(-1.5, 0, closeT);
    }
  });

  const toppingsVisible = progress > 0.14;
  const baked = progress > 0.5;
  const boxed = progress > 0.64;

  return (
    <group ref={pizzaRef} position={[0.45, 1.05, -0.5]}>
      {/* Pizza Dough */}
      <mesh castShadow>
        <cylinderGeometry args={[0.24, 0.25, 0.035, 24]} />
        <meshStandardMaterial color={baked ? '#D97706' : '#FDE68A'} roughness={0.7} />
      </mesh>
      {/* Cheese & Sauce Layer */}
      {toppingsVisible && (
        <group position={[0, 0.022, 0]}>
          <mesh>
            <cylinderGeometry args={[0.21, 0.21, 0.012, 20]} />
            <meshStandardMaterial color={baked ? '#F59E0B' : '#DC2626'} />
          </mesh>
          {[
            [0.08, 0.05],
            [-0.09, 0.04],
            [0.02, -0.09],
            [-0.06, -0.07],
            [0.11, -0.04],
          ].map(([px, pz], idx) => (
            <mesh key={idx} position={[px, 0.01, pz]}>
              <cylinderGeometry args={[0.035, 0.035, 0.01, 12]} />
              <meshStandardMaterial color="#B91C1C" />
            </mesh>
          ))}
        </group>
      )}
      {/* Pizza Box Closing */}
      {boxed && (
        <group position={[0, 0.01, 0]}>
          <mesh position={[0, -0.01, 0]}>
            <boxGeometry args={[0.56, 0.04, 0.56]} />
            <meshStandardMaterial color="#E5E7EB" />
          </mesh>
          <group ref={boxLidRef} position={[0, 0.03, -0.28]}>
            <mesh position={[0, 0.01, 0.28]}>
              <boxGeometry args={[0.56, 0.025, 0.56]} />
              <meshStandardMaterial color="#D71935" />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

function BurgerPrep({ progress }) {
  const burgerRef = useRef();

  useFrame(() => {
    if (!burgerRef.current) return;
    const slideT = THREE.MathUtils.clamp((progress - 0.72) / 0.28, 0, 1);
    const ease = 1 - Math.pow(1 - slideT, 3);
    burgerRef.current.position.x = THREE.MathUtils.lerp(1.55, PICKUP_POS[0] + 0.26, ease);
    burgerRef.current.position.z = THREE.MathUtils.lerp(-0.52, PICKUP_POS[2] + 0.14, ease);
  });

  const pattyDrop = THREE.MathUtils.clamp((progress - 0.15) / 0.18, 0, 1);
  const vegDrop = THREE.MathUtils.clamp((progress - 0.32) / 0.16, 0, 1);
  const topBunDrop = THREE.MathUtils.clamp((progress - 0.48) / 0.18, 0, 1);
  const wrapped = progress > 0.68;

  return (
    <group ref={burgerRef} position={[1.55, 1.04, -0.52]}>
      {/* Bottom Bun */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.13, 0.05, 18]} />
        <meshStandardMaterial color="#D97706" roughness={0.6} />
      </mesh>
      {/* Patty */}
      {progress > 0.15 && (
        <mesh position={[0, THREE.MathUtils.lerp(0.45, 0.08, pattyDrop), 0]} castShadow>
          <cylinderGeometry args={[0.145, 0.145, 0.045, 18]} />
          <meshStandardMaterial color="#5C2D16" roughness={0.75} />
        </mesh>
      )}
      {/* Lettuce & Cheese */}
      {progress > 0.32 && (
        <group position={[0, THREE.MathUtils.lerp(0.5, 0.12, vegDrop), 0]}>
          <mesh>
            <boxGeometry args={[0.25, 0.015, 0.25]} />
            <meshStandardMaterial color="#FBBF24" />
          </mesh>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.155, 0.155, 0.018, 12]} />
            <meshStandardMaterial color="#22C55E" />
          </mesh>
        </group>
      )}
      {/* Top Bun */}
      {progress > 0.48 && (
        <mesh position={[0, THREE.MathUtils.lerp(0.55, 0.16, topBunDrop), 0]} castShadow>
          <sphereGeometry args={[0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#D97706" roughness={0.55} />
        </mesh>
      )}
      {/* Gold Wrapper */}
      {wrapped && (
        <mesh position={[0, 0.11, 0]}>
          <boxGeometry args={[0.32, 0.2, 0.32]} />
          <meshStandardMaterial color="#F5B942" transparent opacity={0.78} roughness={0.4} />
        </mesh>
      )}
    </group>
  );
}

function SnackDessertPrep({ progress, isDessert }) {
  const trayRef = useRef();
  useFrame(() => {
    if (!trayRef.current) return;
    const slideT = THREE.MathUtils.clamp((progress - 0.5) / 0.5, 0, 1);
    const ease = 1 - Math.pow(1 - slideT, 3);
    trayRef.current.position.x = THREE.MathUtils.lerp(0.0, PICKUP_POS[0], ease);
    trayRef.current.position.z = THREE.MathUtils.lerp(-0.55, PICKUP_POS[2], ease);
  });

  return (
    <group ref={trayRef} position={[0, 1.04, -0.55]}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.34, 0.04, 0.24]} />
        <meshStandardMaterial color="#181B24" />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[0.24, 0.09, 0.16]} />
        <meshStandardMaterial color={isDessert ? '#451A03' : '#F59E0B'} />
      </mesh>
    </group>
  );
}

export default function FoodPrepAnimations({ activePrep, preparedItems = [], onPrepFinished }) {
  const startTimeRef = useRef(null);
  const progressRef = useRef(0);
  const doneCalledRef = useRef(false);

  useEffect(() => {
    if (activePrep) {
      startTimeRef.current = null;
      progressRef.current = 0;
      doneCalledRef.current = false;
    }
  }, [activePrep?.id]);

  useFrame((state) => {
    if (!activePrep) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.getElapsedTime();
    }
    const elapsed = state.clock.getElapsedTime() - startTimeRef.current;
    const duration = 2.6;
    progressRef.current = Math.min(1, elapsed / duration);
    if (progressRef.current >= 1 && !doneCalledRef.current) {
      doneCalledRef.current = true;
      onPrepFinished?.(activePrep);
    }
  });

  const p = progressRef.current;

  return (
    <group>
      {/* Active Animated Preparation */}
      {activePrep && activePrep.animType === 'popcorn' && <PopcornPrep progress={p} />}
      {activePrep && activePrep.animType === 'beverage' && (
        <BeveragePrep
          progress={p}
          accentColor={
            activePrep.name?.toLowerCase().includes('sprite')
              ? '#29C77A'
              : activePrep.name?.toLowerCase().includes('pepsi')
                ? '#2563EB'
                : activePrep.name?.toLowerCase().includes('coffee')
                  ? '#92400E'
                  : '#D71935'
          }
        />
      )}
      {activePrep && activePrep.animType === 'pizza' && <PizzaPrep progress={p} />}
      {activePrep && activePrep.animType === 'burger' && <BurgerPrep progress={p} />}
      {activePrep && (activePrep.animType === 'snack' || activePrep.animType === 'dessert') && (
        <SnackDessertPrep progress={p} isDessert={activePrep.animType === 'dessert'} />
      )}

      {/* Persistent Prepared Items Resting on Pickup Tray */}
      {preparedItems.slice(-4).map((item, idx) => {
        const xOff = PICKUP_POS[0] - 0.35 + (idx % 2) * 0.34;
        const zOff = PICKUP_POS[2] - 0.12 + Math.floor(idx / 2) * 0.28;
        if (item.animType === 'popcorn') {
          return (
            <group key={item.uid} position={[xOff, 1.04, zOff]} scale={0.78}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.16, 0.11, 0.32, 12]} />
                <meshStandardMaterial color="#D71935" />
              </mesh>
              <mesh position={[0, 0.33, 0]}>
                <sphereGeometry args={[0.14, 10, 10]} />
                <meshStandardMaterial color="#FDE68A" />
              </mesh>
            </group>
          );
        }
        if (item.animType === 'beverage') {
          return (
            <group key={item.uid} position={[xOff, 1.04, zOff]} scale={0.82}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.11, 0.085, 0.32, 12]} />
                <meshStandardMaterial color="#D71935" />
              </mesh>
              <mesh position={[0, 0.33, 0]}>
                <cylinderGeometry args={[0.115, 0.115, 0.025, 12]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
            </group>
          );
        }
        if (item.animType === 'pizza') {
          return (
            <mesh key={item.uid} position={[xOff, 1.06, zOff]}>
              <boxGeometry args={[0.42, 0.05, 0.42]} />
              <meshStandardMaterial color="#D71935" />
            </mesh>
          );
        }
        return (
          <mesh key={item.uid} position={[xOff, 1.09, zOff]}>
            <boxGeometry args={[0.24, 0.14, 0.24]} />
            <meshStandardMaterial color="#F5B942" />
          </mesh>
        );
      })}
    </group>
  );
}
