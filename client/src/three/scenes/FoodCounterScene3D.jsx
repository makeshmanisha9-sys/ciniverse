import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import CustomerCharacter from '../characters/CustomerCharacter';
import StaffCharacter from '../characters/StaffCharacter';
import FoodPrepAnimations from '../food/FoodPrepAnimations';
import { prefersReducedMotion } from '../../utils/webgl';

const CAMERA_PRESETS = {
  lounge: { pos: [0.2, 2.75, 5.2], look: [0, 1.35, -0.8] },
  popcorn: { pos: [-2.1, 2.2, 2.5], look: [-2.35, 1.45, -0.6] },
  beverage: { pos: [-0.85, 2.1, 2.4], look: [-0.95, 1.45, -0.6] },
  pizza: { pos: [0.6, 2.2, 2.5], look: [0.45, 1.4, -0.8] },
  burger: { pos: [1.75, 2.1, 2.5], look: [1.6, 1.4, -0.6] },
  pickup: { pos: [2.4, 2.2, 2.6], look: [2.45, 1.25, -0.25] },
};

function ConcessionCameraController({ cameraFocus = 'lounge', mouseParallaxRef, controlsRef }) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.lounge.pos));
  const desiredLook = useRef(new THREE.Vector3(...CAMERA_PRESETS.lounge.look));

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraFocus] || CAMERA_PRESETS.lounge;
    desiredPos.current.set(...preset.pos);
    desiredLook.current.set(...preset.look);
  }, [cameraFocus]);

  useFrame((_, delta) => {
    const reduced = prefersReducedMotion();
    const px = reduced ? 0 : mouseParallaxRef.current.x * 0.35;
    const py = reduced ? 0 : mouseParallaxRef.current.y * 0.16;

    const targetWithParallax = new THREE.Vector3(
      desiredPos.current.x + px,
      desiredPos.current.y + py,
      desiredPos.current.z
    );
    const step = reduced ? 1 : Math.min(1, delta * 3.2);
    camera.position.lerp(targetWithParallax, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredLook.current, step);
      controlsRef.current.update();
    }
  });

  return null;
}

function StationWrapper({ label, category, activeCategory, onSelectStation, position, children }) {
  const [hovered, setHovered] = useState(false);
  const isActive = activeCategory === category;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelectStation?.(category);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {children}
      {/* Interactive Highlight Ring */}
      {(hovered || isActive) && (
        <mesh position={[0, 1.03, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.48, 24]} />
          <meshBasicMaterial color={isActive ? '#D71935' : '#F5B942'} />
        </mesh>
      )}
      {hovered && (
        <Text
          position={[0, 2.25, 0]}
          fontSize={0.16}
          color="#F5B942"
          anchorX="center"
          anchorY="middle"
        >
          {label}
        </Text>
      )}
    </group>
  );
}

function CinemaConcessionEnvironment({
  activeCategory,
  onSelectStation,
  hasCompletedOrder,
}) {
  return (
    <group>
      {/* Checkered Luxury Cinema Lounge Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color="#10131C" roughness={0.7} />
      </mesh>
      {/* Crimson Red Carpet Runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 1.8]} receiveShadow>
        <planeGeometry args={[8.5, 2.2]} />
        <meshStandardMaterial color="#4D0B17" roughness={0.85} />
      </mesh>

      {/* Back Cinema Wall */}
      <mesh position={[0, 2.5, -2.5]} receiveShadow>
        <boxGeometry args={[14, 5, 0.2]} />
        <meshStandardMaterial color="#12151E" roughness={0.8} />
      </mesh>

      {/* Glowing Overhead Marquee Sign + Animated Cinema Bulbs */}
      <group position={[0, 3.85, -2.35]}>
        <RoundedBox args={[5.4, 0.72, 0.14]} radius={0.08}>
          <meshStandardMaterial color="#181B24" metalness={0.3} roughness={0.4} />
        </RoundedBox>
        {/* Marquee rim lights */}
        {[-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4].map((bx, i) => (
          <mesh key={i} position={[bx, 0.34, 0.08]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#E8B84B' : '#E50914'} />
          </mesh>
        ))}
        <Text position={[0, 0.05, 0.09]} fontSize={0.32} color="#F5B942" anchorX="center" anchorY="middle">
          CINEVERSE LOUNGE
        </Text>
        <Text position={[0, -0.2, 0.09]} fontSize={0.13} color="#D71935" anchorX="center" anchorY="middle">
          FRESH POPCORN • DRINKS • GOURMET BITES
        </Text>
      </group>

      {/* Soft Overhead Volumetric Concession Light Cones */}
      {[-2.1, 0, 2.1].map((lx, idx) => (
        <mesh key={`cone-${lx}`} position={[lx, 2.8, -0.45]} rotation={[0.08, 0, 0]}>
          <cylinderGeometry args={[0.18, 1.35, 3.6, 18, 1, true]} />
          <meshBasicMaterial
            color={idx === 1 ? '#E8B84B' : '#E50914'}
            transparent
            opacity={0.06}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Menu Boards on Back Wall */}
      {[
        { x: -3.2, title: 'POPCORN & COMBOS', sub: 'Salted • Caramel • Cheddar' },
        { x: 0, title: 'PIZZA & BURGERS', sub: 'Artisan Crust • Brioche Grill' },
        { x: 3.2, title: 'CHILLED DRINKS', sub: 'Coke • Pepsi • Cold Brew' },
      ].map((board) => (
        <group key={board.title} position={[board.x, 2.55, -2.35]}>
          <RoundedBox args={[2.4, 1.05, 0.08]} radius={0.05}>
            <meshStandardMaterial color="#0A0C12" emissive="#181B24" emissiveIntensity={0.4} />
          </RoundedBox>
          <Text position={[0, 0.22, 0.06]} fontSize={0.15} color="#F5B942" anchorX="center">
            {board.title}
          </Text>
          <Text position={[0, -0.08, 0.06]} fontSize={0.11} color="#A5A8B2" anchorX="center">
            {board.sub}
          </Text>
        </group>
      ))}

      {/* Food Display Shelves behind counter */}
      <group position={[-2.9, 1.4, -2.15]}>
        <mesh>
          <boxGeometry args={[1.4, 0.06, 0.35]} />
          <meshStandardMaterial color="#272C3D" />
        </mesh>
        {[-0.4, 0, 0.4].map((x, i) => (
          <mesh key={i} position={[x, 0.16, 0]}>
            <cylinderGeometry args={[0.1, 0.08, 0.24, 10]} />
            <meshStandardMaterial color={i === 1 ? '#F5B942' : '#D71935'} />
          </mesh>
        ))}
      </group>

      {/* Main Concession Counter */}
      <group position={[0, 0.5, -0.45]}>
        <RoundedBox args={[6.8, 1.0, 1.15]} radius={0.04} castShadow receiveShadow>
          <meshStandardMaterial color="#1A1E29" roughness={0.5} />
        </RoundedBox>
        {/* Countertop Marble */}
        <mesh position={[0, 0.52, 0]} receiveShadow>
          <boxGeometry args={[6.95, 0.06, 1.25]} />
          <meshStandardMaterial color="#2A2F40" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* Crimson + Gold LED Front Trim */}
        <mesh position={[0, 0.32, 0.585]}>
          <boxGeometry args={[6.6, 0.05, 0.02]} />
          <meshStandardMaterial color="#D71935" emissive="#D71935" emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[0, 0.12, 0.585]}>
          <boxGeometry args={[6.6, 0.025, 0.02]} />
          <meshStandardMaterial color="#F5B942" emissive="#F5B942" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* 1. Popcorn Machine Station (Left) */}
      <StationWrapper
        label="Popcorn Station"
        category="Popcorn"
        activeCategory={activeCategory}
        onSelectStation={onSelectStation}
        position={[-2.35, 0, -0.62]}
      >
        <mesh position={[0, 1.22, 0]} castShadow>
          <boxGeometry args={[0.72, 0.36, 0.58]} />
          <meshStandardMaterial color="#D71935" roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.68, 0]}>
          <boxGeometry args={[0.66, 0.58, 0.52]} />
          <meshStandardMaterial color="#E5E7EB" transparent opacity={0.32} roughness={0.1} />
        </mesh>
        <mesh position={[0, 2.02, 0]} castShadow>
          <boxGeometry args={[0.74, 0.14, 0.6]} />
          <meshStandardMaterial color="#F5B942" metalness={0.35} roughness={0.3} />
        </mesh>
        <pointLight position={[0, 1.75, 0]} intensity={0.9} distance={3} color="#FDE68A" />
      </StationWrapper>

      {/* 2. Beverage Dispenser Station */}
      <StationWrapper
        label="Beverage Station"
        category="Beverages"
        activeCategory={activeCategory}
        onSelectStation={onSelectStation}
        position={[-0.95, 0, -0.68]}
      >
        <mesh position={[0, 1.42, -0.1]} castShadow>
          <boxGeometry args={[0.78, 0.78, 0.42]} />
          <meshStandardMaterial color="#272C3D" metalness={0.5} roughness={0.3} />
        </mesh>
        {[-0.22, 0, 0.22].map((nx, idx) => (
          <group key={idx} position={[nx, 1.6, 0.13]}>
            <mesh>
              <boxGeometry args={[0.14, 0.18, 0.04]} />
              <meshStandardMaterial
                color={idx === 0 ? '#D71935' : idx === 1 ? '#2563EB' : '#29C77A'}
                emissive={idx === 0 ? '#D71935' : idx === 1 ? '#2563EB' : '#29C77A'}
                emissiveIntensity={0.4}
              />
            </mesh>
            <mesh position={[0, -0.16, 0.04]}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
              <meshStandardMaterial color="#9CA3AF" metalness={0.8} />
            </mesh>
          </group>
        ))}
      </StationWrapper>

      {/* 3. Pizza Preparation Counter & Oven */}
      <StationWrapper
        label="Pizza Oven"
        category="Pizza"
        activeCategory={activeCategory}
        onSelectStation={onSelectStation}
        position={[0.45, 0, -0.7]}
      >
        {/* Brick Oven behind prep slab */}
        <group position={[0, 1.4, -0.82]}>
          <mesh castShadow>
            <boxGeometry args={[1.05, 0.85, 0.65]} />
            <meshStandardMaterial color="#4B1D1D" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.05, 0.34]}>
            <boxGeometry args={[0.62, 0.38, 0.05]} />
            <meshStandardMaterial color="#F97316" emissive="#F97316" emissiveIntensity={1.2} />
          </mesh>
        </group>
        {/* Marble Pizza Prep Board */}
        <mesh position={[0, 1.04, 0.15]}>
          <boxGeometry args={[0.72, 0.04, 0.54]} />
          <meshStandardMaterial color="#D1D5DB" roughness={0.4} />
        </mesh>
      </StationWrapper>

      {/* 4. Burger Grill Station */}
      <StationWrapper
        label="Burger Grill"
        category="Burgers"
        activeCategory={activeCategory}
        onSelectStation={onSelectStation}
        position={[1.55, 0, -0.68]}
      >
        <mesh position={[0, 1.12, -0.1]} castShadow>
          <boxGeometry args={[0.76, 0.18, 0.46]} />
          <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.65, -0.22]}>
          <boxGeometry args={[0.78, 0.24, 0.32]} />
          <meshStandardMaterial color="#1F2937" metalness={0.5} />
        </mesh>
      </StationWrapper>

      {/* 5. Order Pickup Area (Right side of counter) */}
      <group position={[2.45, 1.04, -0.25]}>
        <mesh receiveShadow>
          <boxGeometry args={[1.05, 0.04, 0.72]} />
          <meshStandardMaterial
            color={hasCompletedOrder ? '#29C77A' : '#F5B942'}
            emissive={hasCompletedOrder ? '#29C77A' : '#F5B942'}
            emissiveIntensity={0.25}
          />
        </mesh>
        <Text position={[0, 0.05, 0.4]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.12} color="#F5B942" anchorX="center">
          ORDER PICKUP
        </Text>
      </group>

      {/* Velvet Rope Stanchions (Cinema Aesthetic) */}
      {[-3.4, 3.4].map((rx) => (
        <group key={rx} position={[rx, 0, 1.4]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.9, 12]} />
            <meshStandardMaterial color="#F5B942" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.92, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color="#F5B942" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.16, 0.18, 0.06, 16]} />
            <meshStandardMaterial color="#F5B942" metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function FoodCounterScene3D({
  characterAnim,
  characterTargetPos,
  characterRotY,
  speechText,
  moodLabel,
  activeCategory,
  onSelectStation,
  activePrep,
  preparedItems,
  onPrepFinished,
  cameraFocus,
  isCelebrating,
}) {
  const controlsRef = useRef();
  const mouseParallaxRef = useRef({ x: 0, y: 0 });

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseParallaxRef.current = { x: nx, y: -ny };
  };

  return (
    <div onPointerMove={handlePointerMove} className="w-full h-full relative">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0.2, 2.75, 5.2], fov: 46 }}
      >
        <color attach="background" args={['#08090D']} />
        <fog attach="fog" args={['#08090D', 8, 18]} />
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.15}
          color="#FFF3E0"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-3, 3.2, 1.5]} intensity={1.1} color="#D71935" distance={9} />
        <pointLight position={[3, 3.2, 1.5]} intensity={1.0} color="#F5B942" distance={9} />

        <Suspense fallback={null}>
          <CinemaConcessionEnvironment
            activeCategory={activeCategory}
            onSelectStation={onSelectStation}
            hasCompletedOrder={isCelebrating}
          />

          <CustomerCharacter
            animationState={characterAnim}
            targetPosition={characterTargetPos}
            targetRotationY={characterRotY}
            speechText={speechText}
            moodLabel={moodLabel}
          />

          <StaffCharacter
            isPreparing={Boolean(activePrep)}
            isCelebrating={isCelebrating}
          />

          <FoodPrepAnimations
            activePrep={activePrep}
            preparedItems={preparedItems}
            onPrepFinished={onPrepFinished}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={2.8}
          maxDistance={8.5}
          minPolarAngle={0.45}
          maxPolarAngle={Math.PI / 2 - 0.08}
        />
        <ConcessionCameraController
          cameraFocus={cameraFocus}
          mouseParallaxRef={mouseParallaxRef}
          controlsRef={controlsRef}
        />
      </Canvas>
    </div>
  );
}
