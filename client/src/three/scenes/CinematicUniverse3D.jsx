import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export const SCENE_THEMES = {
  home: {
    fogColor: '#05060c',
    fogDensity: 0.042,
    ambientColor: '#1a1c2e',
    ambientIntensity: 0.45,
    primaryColor: '#e8b84b', // Warm gold
    secondaryColor: '#e50914', // Electric crimson
    accentColor: '#9fb4d8', // Cool projector moonlight
    dustOpacity: 0.55,
    bokehOpacity: 0.42,
    beamIntensity: 0.24,
    showReels: true,
    showScreens: true,
    showRibbons: true,
    showAuditorium: false,
  },
  movie_detail: {
    fogColor: '#07050a',
    fogDensity: 0.048,
    ambientColor: '#251722',
    ambientIntensity: 0.5,
    primaryColor: '#e8b84b',
    secondaryColor: '#e50914',
    accentColor: '#f3d19c',
    dustOpacity: 0.5,
    bokehOpacity: 0.36,
    beamIntensity: 0.22,
    showReels: false,
    showScreens: true,
    showRibbons: true,
    showAuditorium: false,
  },
  seat_selection: {
    fogColor: '#04050a',
    fogDensity: 0.055,
    ambientColor: '#131726',
    ambientIntensity: 0.35,
    primaryColor: '#9fb4d8', // Subtle cool screen glow
    secondaryColor: '#e50914', // Soft red aisle glow
    accentColor: '#e8b84b',
    dustOpacity: 0.26, // Keep foreground seat map ultra-readable
    bokehOpacity: 0.16,
    beamIntensity: 0.15,
    showReels: false,
    showScreens: false,
    showRibbons: false,
    showAuditorium: true,
  },
  checkout: {
    fogColor: '#07060a',
    fogDensity: 0.045,
    ambientColor: '#261e12',
    ambientIntensity: 0.48,
    primaryColor: '#e8b84b', // Premiere champagne gold
    secondaryColor: '#f6d37f',
    accentColor: '#e50914',
    dustOpacity: 0.62,
    bokehOpacity: 0.52,
    beamIntensity: 0.23,
    showReels: false,
    showScreens: false,
    showRibbons: true,
    showAuditorium: false,
  },
  default: {
    fogColor: '#06070c',
    fogDensity: 0.046,
    ambientColor: '#1b1d2b',
    ambientIntensity: 0.42,
    primaryColor: '#e8b84b',
    secondaryColor: '#e50914',
    accentColor: '#a6b7d4',
    dustOpacity: 0.42,
    bokehOpacity: 0.3,
    beamIntensity: 0.18,
    showReels: true,
    showScreens: true,
    showRibbons: false,
    showAuditorium: false,
  },
};

/* ============================================================================
   VOLUMETRIC PROJECTOR LIGHT BEAM SHADER
   Soft Fresnel + longitudinal fade with zero hard geometry edges
   ============================================================================ */
function VolumetricBeam({
  position = [0, 5, -8],
  rotation = [0.25, 0, -0.35],
  topRadius = 0.28,
  bottomRadius = 3.8,
  length = 17,
  color = '#e8b84b',
  intensity = 0.22,
  speed = 0.22,
  swayAmp = 0.08,
  phase = 0,
}) {
  const groupRef = useRef();

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uIntensity: { value: intensity },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(clamp(abs(dot(N, V)), 0.0, 1.0), 1.85);
          float fadeLength = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float dustWave = 0.84 + 0.16 * sin(vUv.x * 16.0 + uTime * 0.4) * cos(vUv.y * 8.0 - uTime * 0.25);
          float alpha = fresnel * fadeLength * dustWave * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
  }, []);

  useEffect(() => {
    material.uniforms.uColor.value.set(color);
    material.uniforms.uIntensity.value = intensity;
  }, [color, intensity, material]);

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    material.uniforms.uTime.value = t;
    if (groupRef.current) {
      groupRef.current.rotation.z = rotation[2] + Math.sin(t * speed + phase) * swayAmp;
      groupRef.current.rotation.x = rotation[0] + Math.cos(t * speed * 0.7 + phase) * (swayAmp * 0.5);
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <mesh position={[0, -length * 0.5, 0]} material={material}>
        <cylinderGeometry args={[topRadius, bottomRadius, length, 28, 1, true]} />
      </mesh>
    </group>
  );
}

/* ============================================================================
   SOFT RADIAL BOKEH & CINEMA DUST PARTICLES
   ============================================================================ */
function CinematicParticles({
  count = 200,
  spread = [24, 15, 22],
  zOffset = -6,
  colorA = '#e8b84b',
  colorB = '#e50914',
  colorC = '#d8e2f3',
  opacity = 0.5,
  sizeScale = 1.0,
  speedScale = 1.0,
}) {
  const { positions, seeds, scales, mixVals } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = new Float32Array(count);
    const sc = new Float32Array(count);
    const mx = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread[0];
      pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2] + zOffset;
      s[i] = Math.random() * Math.PI * 2;
      sc[i] = (0.35 + Math.pow(Math.random(), 2.2) * 1.45) * sizeScale;
      mx[i] = Math.random();
    }
    return { positions: pos, seeds: s, scales: sc, mixVals: mx };
  }, [count, spread[0], spread[1], spread[2], zOffset, sizeScale]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(colorA) },
        uColorB: { value: new THREE.Color(colorB) },
        uColorC: { value: new THREE.Color(colorC) },
        uOpacity: { value: opacity },
        uHeight: { value: spread[1] },
        uSpeed: { value: speedScale },
      },
      vertexShader: `
        attribute float aSeed;
        attribute float aScale;
        attribute float aMix;
        uniform float uTime;
        uniform float uHeight;
        uniform float uSpeed;
        varying float vMix;
        varying float vTwinkle;
        void main() {
          vMix = aMix;
          vec3 p = position;
          float t = uTime * uSpeed;
          p.y = mod(p.y + t * (0.14 + aScale * 0.04) + uHeight * 0.5, uHeight) - uHeight * 0.5;
          p.x += sin(t * 0.35 + aSeed) * 0.45;
          p.z += cos(t * 0.28 + aSeed * 1.3) * 0.35;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          vTwinkle = 0.55 + 0.45 * sin(t * 1.1 + aSeed * 3.0);
          gl_PointSize = clamp((aScale * 48.0) / max(1.5, -mvPosition.z), 1.5, 24.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uOpacity;
        varying float vMix;
        varying float vTwinkle;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float core = exp(-dist * dist * 16.0);
          float halo = smoothstep(0.5, 0.08, dist) * 0.42;
          vec3 col = vMix < 0.48
            ? mix(uColorA, uColorC, vMix / 0.48)
            : mix(uColorC, uColorB, (vMix - 0.48) / 0.52);
          gl_FragColor = vec4(col, (core + halo) * vTwinkle * uOpacity);
        }
      `,
    });
  }, []);

  useEffect(() => {
    material.uniforms.uColorA.value.set(colorA);
    material.uniforms.uColorB.value.set(colorB);
    material.uniforms.uColorC.value.set(colorC);
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uSpeed.value = speedScale;
  }, [colorA, colorB, colorC, opacity, speedScale, material]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <points material={material}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aSeed" count={count} array={seeds} itemSize={1} />
        <bufferAttribute attach="attributes-aScale" count={count} array={scales} itemSize={1} />
        <bufferAttribute attach="attributes-aMix" count={count} array={mixVals} itemSize={1} />
      </bufferGeometry>
    </points>
  );
}

/* ============================================================================
   DISTANT ILLUMINATED CINEMA SCREENS
   ============================================================================ */
function DistantCinemaScreen({
  position = [0, 1.5, -18],
  rotation = [0, 0, 0],
  size = [7.6, 3.3],
  glowColor = '#e8b84b',
  rimColor = '#e50914',
  phase = 0,
}) {
  const screenRef = useRef();
  const haloRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (screenRef.current) {
      screenRef.current.material.emissiveIntensity = 0.28 + Math.sin(t * 0.55 + phase) * 0.1;
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = 0.08 + Math.sin(t * 0.55 + phase) * 0.035;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Sleek metallic frame */}
      <mesh>
        <boxGeometry args={[size[0] + 0.18, size[1] + 0.18, 0.06]} />
        <meshStandardMaterial color="#11131d" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* Illuminated cinema projection surface */}
      <mesh ref={screenRef} position={[0, 0, 0.04]}>
        <planeGeometry args={size} />
        <meshStandardMaterial
          color="#0a0c15"
          emissive={glowColor}
          emissiveIntensity={0.3}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      {/* Thin crimson/gold architectural top/bottom light bar */}
      <mesh position={[0, size[1] * 0.5 + 0.08, 0.04]}>
        <boxGeometry args={[size[0] * 0.68, 0.025, 0.02]} />
        <meshBasicMaterial color={rimColor} transparent opacity={0.55} />
      </mesh>
      {/* Soft ambient screen wash */}
      <mesh ref={haloRef} position={[0, 0, -0.05]}>
        <planeGeometry args={[size[0] * 1.45, size[1] * 1.65]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
   ARCHITECTURAL ABSTRACT 3D FILM REEL
   ============================================================================ */
function AbstractFilmReel({
  position = [-7.8, 2.2, -13],
  rotation = [0.22, 0.45, 0.1],
  scale = 1.1,
  speed = 0.045,
}) {
  const spinRef = useRef();

  useFrame((_, delta) => {
    if (spinRef.current) {
      spinRef.current.rotation.z += delta * speed;
    }
  });

  const spokes = useMemo(() => [0, 1, 2, 3, 4, 5], []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={spinRef}>
        {/* Outer beveled rim */}
        <mesh>
          <torusGeometry args={[2.1, 0.09, 14, 48]} />
          <meshStandardMaterial color="#1b1f2c" metalness={0.85} roughness={0.26} />
        </mesh>
        {/* Subtle gold highlight ring */}
        <mesh position={[0, 0, 0.04]}>
          <torusGeometry args={[2.02, 0.018, 8, 48]} />
          <meshStandardMaterial
            color="#e8b84b"
            emissive="#e8b84b"
            emissiveIntensity={0.35}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
        {/* Inner spool core */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.24, 24]} />
          <meshStandardMaterial color="#141722" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* Spoke cutouts & structural arms */}
        {spokes.map((idx) => {
          const angle = (idx / 6) * Math.PI * 2;
          return (
            <group key={idx} rotation={[0, 0, angle]}>
              <mesh position={[0, 1.28, 0]}>
                <boxGeometry args={[0.14, 1.52, 0.07]} />
                <meshStandardMaterial color="#181c28" metalness={0.82} roughness={0.28} />
              </mesh>
              {/* Small gold reel aperture accent */}
              <mesh position={[0, 1.32, 0.05]}>
                <cylinderGeometry args={[0.13, 0.13, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]} />
                <meshStandardMaterial color="#0b0c12" metalness={0.6} roughness={0.4} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ============================================================================
   SLOW FLOATING CURVED FILM STRIP RIBBON
   ============================================================================ */
function FloatingFilmRibbon({
  points,
  color = '#1b1f2e',
  edgeColor = '#e8b84b',
  speed = 0.05,
  phase = 0,
}) {
  const groupRef = useRef();

  const curveGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 54, 0.18, 6, false);
  }, [points]);

  useEffect(() => () => curveGeometry.dispose(), [curveGeometry]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * speed + phase) * 0.45;
      groupRef.current.rotation.z = Math.cos(t * speed * 0.8 + phase) * 0.05;
    }
  });

  return (
    <group ref={groupRef} scale={[1, 0.22, 1]}>
      <mesh geometry={curveGeometry}>
        <meshStandardMaterial
          color={color}
          emissive={edgeColor}
          emissiveIntensity={0.14}
          transparent
          opacity={0.46}
          metalness={0.65}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

/* ============================================================================
   SEAT SELECTION AUDITORIUM ENVIRONMENT (Screen + Soft Crimson Aisle Strips)
   ============================================================================ */
function AuditoriumAtmosphere() {
  const screenGlowRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (screenGlowRef.current) {
      screenGlowRef.current.material.emissiveIntensity = 0.34 + Math.sin(t * 0.7) * 0.08;
    }
  });

  return (
    <group>
      {/* Distant Curved Auditorium Cinema Screen */}
      <group position={[0, 3.1, -18]}>
        <mesh ref={screenGlowRef}>
          <planeGeometry args={[15.5, 5.8]} />
          <meshStandardMaterial
            color="#0b1020"
            emissive="#4c6b9c"
            emissiveIntensity={0.34}
            roughness={0.45}
          />
        </mesh>
        {/* Subtle Screen Light Spill */}
        <mesh position={[0, 0, -0.1]}>
          <planeGeometry args={[21, 9]} />
          <meshBasicMaterial
            color="#5877a8"
            transparent
            opacity={0.09}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Soft Red Aisle Floor Strip Lights */}
      {[-5.6, 5.6].map((x, idx) => (
        <group key={x} position={[x, -3.5, -10]} rotation={[0, idx === 0 ? 0.14 : -0.14, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.14, 16]} />
            <meshBasicMaterial
              color="#e50914"
              transparent
              opacity={0.42}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.4, 16]} />
            <meshBasicMaterial
              color="#e50914"
              transparent
              opacity={0.08}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================================================================
   PARALLAX + SCROLL-DRIVEN CAMERA RIG
   ============================================================================ */
function UniverseCameraRig({ pointerRef, scrollRef, reducedMotion }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 0.2, 7.5));
  const targetLook = useRef(new THREE.Vector3(0, 0, -10));

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const mx = pointerRef.current.x;
    const my = pointerRef.current.y;
    const scrollShift = Math.min(1.6, (scrollRef.current || 0) * 1.4);

    targetPos.current.set(mx * 0.72, my * 0.42 - scrollShift * 0.45 + 0.15, 7.6 - scrollShift * 0.9);
    targetLook.current.set(mx * 0.22, my * 0.12 - scrollShift * 0.35, -12);

    const step = Math.min(1, delta * 2.2);
    camera.position.lerp(targetPos.current, step);
    camera.lookAt(targetLook.current);
  });

  return null;
}

/* ============================================================================
   MAIN UNIVERSE SCENE GRAPH
   ============================================================================ */
function UniverseContent({ mode, isMobile, reducedMotion, pointerRef, scrollRef }) {
  const theme = SCENE_THEMES[mode] || SCENE_THEMES.default;

  const dustCount = isMobile ? 75 : 190;
  const bokehCount = isMobile ? 20 : 58;
  const speedScale = reducedMotion ? 0 : 1;

  return (
    <>
      <color attach="background" args={[theme.fogColor]} />
      <fogExp2 attach="fog" args={[theme.fogColor, theme.fogDensity]} />
      <ambientLight color={theme.ambientColor} intensity={theme.ambientIntensity} />

      {/* Warm golden & crimson studio key lights for architectural reels & ribbons */}
      <pointLight position={[-9, 6, -4]} color={theme.primaryColor} intensity={2.1} distance={28} />
      <pointLight position={[9, -3, -5]} color={theme.secondaryColor} intensity={1.9} distance={26} />
      <directionalLight position={[0, 8, -2]} color={theme.accentColor} intensity={0.45} />

      {/* Soft Volumetric Projector Beams */}
      <VolumetricLightSet theme={theme} isMobile={isMobile} />

      {/* Layered Floating Dust & Soft Bokeh Particles */}
      <CinematicParticles
        count={dustCount}
        spread={[26, 16, 22]}
        zOffset={-6}
        colorA={theme.primaryColor}
        colorB={theme.secondaryColor}
        colorC={theme.accentColor}
        opacity={theme.dustOpacity}
        sizeScale={isMobile ? 0.8 : 0.95}
        speedScale={speedScale}
      />

      {!isMobile && (
        <CinematicParticles
          count={bokehCount}
          spread={[24, 14, 18]}
          zOffset={-5}
          colorA={theme.primaryColor}
          colorB={theme.secondaryColor}
          colorC="#ffffff"
          opacity={theme.bokehOpacity}
          sizeScale={2.15}
          speedScale={speedScale * 0.65}
        />
      )}

      {/* Distant Illuminated Screens */}
      {theme.showScreens && !isMobile && (
        <group>
          <DistantCinemaScreen
            position={[-7.2, 2.5, -19]}
            rotation={[0.04, 0.28, 0]}
            size={[6.4, 2.8]}
            glowColor={theme.primaryColor}
            rimColor={theme.secondaryColor}
            phase={0.4}
          />
          <DistantCinemaScreen
            position={[7.6, -1.3, -21]}
            rotation={[-0.03, -0.32, 0]}
            size={[7.4, 3.2]}
            glowColor={theme.accentColor}
            rimColor={theme.primaryColor}
            phase={2.2}
          />
        </group>
      )}

      {/* Slow-moving Architectural 3D Film Reels */}
      {theme.showReels && !isMobile && (
        <group>
          <AbstractFilmReel
            position={[-8.6, 2.7, -14]}
            rotation={[0.26, 0.52, 0.1]}
            scale={1.08}
            speed={0.04}
          />
          <AbstractFilmReel
            position={[8.9, -2.1, -16]}
            rotation={[-0.18, -0.48, -0.08]}
            scale={0.92}
            speed={-0.032}
          />
        </group>
      )}

      {/* Subtle Floating Curved Film Ribbons */}
      {theme.showRibbons && !isMobile && (
        <group>
          <FloatingFilmRibbon
            points={[
              [-11, -3.2, -11],
              [-4, -1.2, -14],
              [3, 0.9, -15],
              [10, 2.8, -12],
            ]}
            edgeColor={theme.primaryColor}
            speed={0.14}
            phase={0}
          />
          <FloatingFilmRibbon
            points={[
              [11, -3.8, -13],
              [3, -2.1, -16],
              [-4, 1.4, -14],
              [-10, 3.6, -11],
            ]}
            edgeColor={theme.secondaryColor}
            speed={0.12}
            phase={1.8}
          />
        </group>
      )}

      {/* Auditorium Mode Architecture */}
      {theme.showAuditorium && <AuditoriumAtmosphere />}

      <UniverseCameraRig
        pointerRef={pointerRef}
        scrollRef={scrollRef}
        reducedMotion={reducedMotion || isMobile}
      />
    </>
  );
}

function VolumetricLightSet({ theme, isMobile }) {
  return (
    <group>
      <VolumetricBeam
        position={[-5.2, 6.4, -7.5]}
        rotation={[0.22, 0.1, -0.42]}
        topRadius={0.22}
        bottomRadius={4.2}
        length={18}
        color={theme.primaryColor}
        intensity={theme.beamIntensity}
        speed={0.2}
        swayAmp={0.07}
        phase={0}
      />
      <VolumetricBeam
        position={[5.8, 6.2, -8.5]}
        rotation={[0.2, -0.1, 0.38]}
        topRadius={0.22}
        bottomRadius={4.0}
        length={18}
        color={theme.secondaryColor}
        intensity={theme.beamIntensity * 0.88}
        speed={0.17}
        swayAmp={0.06}
        phase={2.1}
      />
      {!isMobile && (
        <VolumetricBeam
          position={[0.4, 7.0, -12.5]}
          rotation={[0.28, 0, 0.04]}
          topRadius={0.35}
          bottomRadius={5.2}
          length={21}
          color={theme.accentColor}
          intensity={theme.beamIntensity * 0.52}
          speed={0.14}
          swayAmp={0.05}
          phase={4.0}
        />
      )}
    </group>
  );
}

export default function CinematicUniverse3D({ mode = 'home', isMobile = false, reducedMotion = false }) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  useEffect(() => {
    if (reducedMotion || isMobile) return;

    const handlePointer = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRef.current = Math.min(1, window.scrollY / maxScroll);
    };

    window.addEventListener('pointermove', handlePointer, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [reducedMotion, isMobile]);

  return (
    <Canvas
      dpr={isMobile ? [1, 1] : [1, 1.4]}
      camera={{ position: [0, 0.15, 7.6], fov: 50, near: 0.1, far: 60 }}
      gl={{
        antialias: !isMobile,
        powerPreference: isMobile ? 'low-power' : 'high-performance',
        alpha: false,
      }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <UniverseContent
        mode={mode}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        pointerRef={pointerRef}
        scrollRef={scrollRef}
      />
    </Canvas>
  );
}
