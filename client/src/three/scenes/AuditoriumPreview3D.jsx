import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { Eye, RotateCcw, Box, Columns2, Volume2 } from 'lucide-react';
import { supportsWebGL, prefersReducedMotion } from '../../utils/webgl';
import CanvasErrorBoundary from '../../components/common/CanvasErrorBoundary';

function CameraRig({ mode, targetSeatPos, resetCounter, controlsRef }) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 7.6, 13.8));
  const desiredLook = useRef(new THREE.Vector3(0, 2.0, -5.0));
  const animating = useRef(false);

  useEffect(() => {
    if (mode === 'seat_pov' && targetSeatPos) {
      desiredPos.current.set(targetSeatPos[0], targetSeatPos[1] + 0.72, targetSeatPos[2] - 0.12);
      desiredLook.current.set(0, 2.7, -7.2);
      animating.current = true;
    } else if (mode === 'front') {
      desiredPos.current.set(0, 2.4, -5.4);
      desiredLook.current.set(0, 1.4, 3.2);
      animating.current = true;
    } else if (mode === 'rear') {
      desiredPos.current.set(0, 5.2, 8.6);
      desiredLook.current.set(0, 2.5, -7.2);
      animating.current = true;
    } else {
      desiredPos.current.set(0, 7.8, 13.8);
      desiredLook.current.set(0, 1.8, -2.5);
      animating.current = true;
    }
  }, [mode, targetSeatPos, resetCounter]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const step = prefersReducedMotion() ? 1 : Math.min(1, delta * 4.8);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredLook.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.08) {
      animating.current = false;
    }
  });

  return null;
}

function SeatMesh({ seat, position, isSelected, viewTier, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const unavailable = seat.status === 'occupied' || seat.status === 'held' || seat.status === 'unavailable';
  const isRecliner = seat.category === 'recliner';
  const isPremium = seat.category === 'premium';

  let color = '#2A3042';
  if (unavailable) color = '#141720';
  else if (isSelected) color = '#D71935';
  else if (hovered) color = '#F5B942';
  else if (viewTier === 'gold') color = '#8C6823';
  else if (viewTier === 'green') color = '#1E5B43';
  else if (isRecliner) color = '#59421E';
  else if (isPremium) color = '#2A3E59';

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (!unavailable && onToggle) onToggle(seat);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!unavailable) setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        castShadow
      >
        <boxGeometry args={[isRecliner ? 0.56 : 0.44, 0.22, 0.44]} />
        <meshStandardMaterial
          color={color}
          emissive={isSelected ? '#D71935' : hovered ? '#F5B942' : '#000000'}
          emissiveIntensity={isSelected ? 0.5 : hovered ? 0.25 : 0}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, 0.25, 0.16]} castShadow>
        <boxGeometry args={[isRecliner ? 0.56 : 0.44, 0.42, 0.1]} />
        <meshStandardMaterial color={color} roughness={0.58} />
      </mesh>
    </group>
  );
}

function AuditoriumScene({
  seats,
  rows,
  seatsPerRow,
  selectedIds,
  seatDetailsMap,
  onToggleSeat,
  movieTitle,
  audioProfile,
  mode,
  overrideSeatId,
  resetCounter,
  enableOrbit = true,
}) {
  const controlsRef = useRef();

  const seatPositions = useMemo(() => {
    const map = new Map();
    const rowSpacing = 1.05;
    const colSpacing = 0.72;
    const centerCol = (seatsPerRow - 1) / 2;

    for (const s of seats) {
      const aisleShift =
        s.colIndex > seatsPerRow - 4 ? 0.5 : s.colIndex > 2 ? 0.2 : -0.2;
      const x = (s.colIndex - centerCol) * colSpacing + aisleShift * 0.4;
      const y = s.rowIndex * 0.28 + 0.22;
      const z = -2.8 + s.rowIndex * rowSpacing;
      map.set(s.seatId, [x, y, z]);
    }
    return map;
  }, [seats, seatsPerRow]);

  const activeSeatPos = useMemo(() => {
    const targetId = overrideSeatId || selectedIds[selectedIds.length - 1];
    if (!targetId) return null;
    return seatPositions.get(targetId) || null;
  }, [overrideSeatId, selectedIds, seatPositions]);

  const halfHallWidth = Math.max(6.8, (seatsPerRow * 0.78) / 2 + 1.5);
  const hallBackZ = -2.8 + rows * 1.05 + 1.2;

  return (
    <>
      <color attach="background" args={['#08090D']} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[4, 10, 6]} intensity={0.85} color="#fff6e6" />
      <pointLight position={[0, 4.5, -5.5]} intensity={1.7} distance={18} color="#F5B942" />
      <pointLight position={[0, 4.2, 2.5]} intensity={0.65} color="#D71935" />

      {/* Cinema Screen & Stage */}
      <group position={[0, 2.8, -7.2]}>
        <mesh>
          <planeGeometry args={[12.6, 5.2]} />
          <meshStandardMaterial color="#121726" emissive="#1f2d4f" emissiveIntensity={0.9} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[13.1, 5.5, 0.08]} />
          <meshStandardMaterial color="#1B1F2B" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Stage apron */}
        <mesh position={[0, -2.95, 0.7]}>
          <boxGeometry args={[halfHallWidth * 2, 0.35, 1.8]} />
          <meshStandardMaterial color="#151822" roughness={0.75} />
        </mesh>
        {/* Screen-channel speakers (L / C / R) */}
        {[-4.2, 0, 4.2].map((sx, idx) => (
          <mesh key={`sc-${idx}`} position={[sx, -2.4, 0.25]}>
            <boxGeometry args={[0.6, 0.45, 0.35]} />
            <meshStandardMaterial color="#272D3E" emissive="#29C77A" emissiveIntensity={0.25} />
          </mesh>
        ))}

        <Text
          position={[0, 0.25, 0.05]}
          fontSize={0.5}
          color="#F5B942"
          anchorX="center"
          anchorY="middle"
          maxWidth={11}
        >
          {movieTitle || 'CINEVERSE'}
        </Text>
        <Text
          position={[0, -0.45, 0.05]}
          fontSize={0.21}
          color="#A5A8B2"
          anchorX="center"
          anchorY="middle"
        >
          ESTIMATED AUDITORIUM PERSPECTIVE
        </Text>
      </group>

      {/* Side Walls + Acoustic Sconces + Surround Speakers */}
      {[-1, 1].map((side) => (
        <group key={`wall-${side}`} position={[side * halfHallWidth, 3.0, (hallBackZ - 7.5) / 2]}>
          <mesh>
            <boxGeometry args={[0.2, 6.8, hallBackZ + 8.5]} />
            <meshStandardMaterial color="#0E1018" roughness={0.85} />
          </mesh>
          {/* Side Surround Speakers */}
          {[-2.2, 1.2, 4.4].map((sz, i) => (
            <group key={`surr-${side}-${i}`} position={[-side * 0.18, 0.45, sz]}>
              <mesh>
                <boxGeometry args={[0.24, 0.42, 0.34]} />
                <meshStandardMaterial color="#2B3245" emissive="#F5B942" emissiveIntensity={0.3} />
              </mesh>
              <mesh position={[0, -0.9, 0]}>
                <boxGeometry args={[0.08, 0.55, 0.12]} />
                <meshStandardMaterial color="#D71935" emissive="#D71935" emissiveIntensity={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Ceiling & Overhead Atmos Speakers */}
      <group position={[0, 6.35, (hallBackZ - 7.5) / 2]}>
        <mesh>
          <boxGeometry args={[halfHallWidth * 2, 0.16, hallBackZ + 8.5]} />
          <meshStandardMaterial color="#0B0D14" roughness={0.9} />
        </mesh>
        {audioProfile?.audioFormat?.includes('Atmos') &&
          [-2.2, 2.2].map((ax) =>
            [-1.5, 2.0].map((az) => (
              <mesh key={`atm-${ax}-${az}`} position={[ax, -0.14, az]}>
                <boxGeometry args={[0.5, 0.12, 0.5]} />
                <meshStandardMaterial color="#27314A" emissive="#38BDF8" emissiveIntensity={0.35} />
              </mesh>
            ))
          )}
      </group>

      {/* Rear Wall & Rear Surrounds */}
      <group position={[0, 3.0, hallBackZ]}>
        <mesh>
          <boxGeometry args={[halfHallWidth * 2, 6.8, 0.2]} />
          <meshStandardMaterial color="#0E1018" roughness={0.85} />
        </mesh>
        {[-2.8, 2.8].map((rx, idx) => (
          <mesh key={`rear-${idx}`} position={[rx, 0.6, -0.2]}>
            <boxGeometry args={[0.45, 0.38, 0.24]} />
            <meshStandardMaterial color="#2B3245" emissive="#F5B942" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>

      {/* Tiered Floor Steps + Aisle Strips */}
      {Array.from({ length: rows }).map((_, r) => (
        <mesh key={r} position={[0, r * 0.28 - 0.05, -2.8 + r * 1.05]} receiveShadow>
          <boxGeometry args={[halfHallWidth * 2 - 0.2, 0.26, 1.04]} />
          <meshStandardMaterial color={r % 2 === 0 ? '#11131A' : '#141720'} roughness={0.85} />
        </mesh>
      ))}

      {/* Seats */}
      {seats.map((seat) => (
        <SeatMesh
          key={seat.seatId}
          seat={seat}
          position={seatPositions.get(seat.seatId) || [0, 0, 0]}
          isSelected={overrideSeatId ? overrideSeatId === seat.seatId : selectedIds.includes(seat.seatId)}
          viewTier={seatDetailsMap?.[seat.seatId]?.viewTier}
          onToggle={onToggleSeat}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enabled={enableOrbit}
        enablePan={false}
        minDistance={2.5}
        maxDistance={22}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />
      <CameraRig
        mode={overrideSeatId ? 'seat_pov' : mode}
        targetSeatPos={activeSeatPos}
        resetCounter={resetCounter}
        controlsRef={controlsRef}
      />
    </>
  );
}

export default function AuditoriumPreview3D({
  seats = [],
  rows = 9,
  seatsPerRow = 14,
  selectedIds = [],
  seatDetailsMap = {},
  onToggleSeat,
  movieTitle,
  audioProfile,
}) {
  const [webGLOk] = useState(() => supportsWebGL());
  const [mode, setMode] = useState('overview');
  const [resetCounter, setResetCounter] = useState(0);
  const [compareMode, setCompareMode] = useState(false);

  const availableSeatIds = useMemo(
    () => seats.filter((s) => !['occupied', 'held', 'unavailable'].includes(s.status)).map((s) => s.seatId),
    [seats]
  );

  const [compareSeatA, setCompareSeatA] = useState('');
  const [compareSeatB, setCompareSeatB] = useState('');

  useEffect(() => {
    if (selectedIds.length >= 2) {
      setCompareSeatA(selectedIds[0]);
      setCompareSeatB(selectedIds[1]);
    } else if (selectedIds.length === 1) {
      setCompareSeatA(selectedIds[0]);
      setCompareSeatB(availableSeatIds.find((id) => id !== selectedIds[0]) || selectedIds[0]);
    } else if (availableSeatIds.length >= 2) {
      setCompareSeatA(availableSeatIds[Math.floor(availableSeatIds.length * 0.5)] || availableSeatIds[0]);
      setCompareSeatB(availableSeatIds[0]);
    }
  }, [selectedIds, availableSeatIds]);

  useEffect(() => {
    if (!selectedIds.length && mode === 'seat_pov') {
      setMode('overview');
    }
  }, [selectedIds.length, mode]);

  const activeSeatId = selectedIds[selectedIds.length - 1] || '';
  const activeDetail = activeSeatId ? seatDetailsMap?.[activeSeatId] : null;

  if (!webGLOk) {
    return (
      <div className="p-6 rounded-3xl bg-[#0E1016] border border-white/10 text-center space-y-2">
        <Box className="w-7 h-7 text-[#E8B84B] mx-auto" />
        <p className="text-sm font-semibold text-white">3D Auditorium Preview Unavailable</p>
        <p className="text-xs text-[#9CA3AF]">
          WebGL is disabled or unsupported in this browser. All seat scores and 2D controls remain functional.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-[#0E1016] border border-white/10 overflow-hidden shadow-cine-card">
      {/* Header + Camera Controls */}
      <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">3D Auditorium View</h3>
            {audioProfile?.audioFormat && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#141720] border border-white/10 text-[10px] text-[#38BDF8]">
                <Volume2 className="w-3 h-3" /> {audioProfile.audioFormat} Speakers Mapped
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#9CA3AF]">
            Estimated 3D auditorium view — not a photorealistic replica of physical theatre geometry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'front', label: 'Front View' },
            { id: 'rear', label: 'Rear View' },
          ].map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => {
                setCompareMode(false);
                setMode(cam.id);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                !compareMode && mode === cam.id
                  ? 'bg-[#E50914] text-white'
                  : 'bg-[#141720] border border-white/10 text-[#9CA3AF] hover:text-white'
              }`}
            >
              {cam.label}
            </button>
          ))}

          <button
            type="button"
            disabled={!selectedIds.length}
            onClick={() => {
              setCompareMode(false);
              setMode((m) => (m === 'seat_pov' ? 'overview' : 'seat_pov'));
            }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition disabled:opacity-40 ${
              !compareMode && mode === 'seat_pov'
                ? 'bg-[#E50914] text-white'
                : 'bg-[#141720] border border-[#E8B84B]/40 text-[#E8B84B]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Selected Seat
          </button>

          <button
            type="button"
            onClick={() => setCompareMode((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              compareMode
                ? 'bg-[#E8B84B] text-[#07070A]'
                : 'bg-[#141720] border border-white/15 text-white hover:border-[#E8B84B]/50'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Compare 2 Seats
          </button>

          <button
            type="button"
            onClick={() => {
              setCompareMode(false);
              setMode('overview');
              setResetCounter((c) => c + 1);
            }}
            aria-label="Reset camera"
            className="p-1.5 rounded-full bg-[#141720] border border-white/15 text-[#9CA3AF] hover:text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Viewing-Angle Indicator HUD */}
      {activeDetail && !compareMode && (
        <div className="px-5 py-2.5 bg-[#141720]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-white">
            Live Sightline ({activeSeatId}):
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#9CA3AF]">
            <span>
              Est. Screen Fill:{' '}
              <strong className="text-[#E8B84B]">{activeDetail.metrics?.screenFillDegrees}°</strong>
            </span>
            <span>
              Off-Centre:{' '}
              <strong className="text-white">{activeDetail.metrics?.offCentreDegrees}°</strong>
            </span>
            <span>
              Neck Angle:{' '}
              <strong className="text-white">{activeDetail.metrics?.neckAngleDegrees}°</strong>
            </span>
            <span>
              View Score:{' '}
              <strong className="text-[#29C77A]">{activeDetail.viewScore}/100</strong>
            </span>
          </div>
        </div>
      )}

      <CanvasErrorBoundary>
        {!compareMode ? (
          <div className="h-72 sm:h-80 w-full">
            <Canvas camera={{ position: [0, 7.8, 13.8], fov: 48 }} dpr={[1, 1.5]}>
              <AuditoriumScene
                seats={seats}
                rows={rows}
                seatsPerRow={seatsPerRow}
                selectedIds={selectedIds}
                seatDetailsMap={seatDetailsMap}
                onToggleSeat={onToggleSeat}
                movieTitle={movieTitle}
                audioProfile={audioProfile}
                mode={mode}
                resetCounter={resetCounter}
              />
            </Canvas>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {[
              { label: 'Seat A', seatId: compareSeatA, setSeatId: setCompareSeatA },
              { label: 'Seat B', seatId: compareSeatB, setSeatId: setCompareSeatB },
            ].map((pane) => {
              const det = seatDetailsMap?.[pane.seatId];
              return (
                <div key={pane.label} className="bg-[#07070A]">
                  <div className="px-3.5 py-2.5 bg-[#141720] border-b border-white/10 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#E8B84B]">{pane.label}</span>
                    <select
                      aria-label={`Select ${pane.label} for 3D comparison`}
                      value={pane.seatId}
                      onChange={(e) => pane.setSeatId(e.target.value)}
                      className="px-2.5 py-1 rounded-full bg-[#0E1016] border border-white/15 text-xs text-white"
                    >
                      {availableSeatIds.map((sid) => (
                        <option key={sid} value={sid}>
                          {sid} ({seatDetailsMap?.[sid]?.viewScore ?? '-'} pts)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="h-56 w-full">
                    <Canvas camera={{ position: [0, 2.5, 2], fov: 56 }} dpr={[1, 1.3]}>
                      <AuditoriumScene
                        seats={seats}
                        rows={rows}
                        seatsPerRow={seatsPerRow}
                        selectedIds={selectedIds}
                        seatDetailsMap={seatDetailsMap}
                        movieTitle={movieTitle}
                        audioProfile={audioProfile}
                        overrideSeatId={pane.seatId}
                        enableOrbit={false}
                      />
                    </Canvas>
                  </div>
                  {det && (
                    <div className="px-3.5 py-2.5 bg-[#0E1016] border-t border-white/10 grid grid-cols-2 gap-1 text-[11px] text-[#9CA3AF]">
                      <span>View Score: <strong className="text-[#29C77A]">{det.viewScore}/100</strong></span>
                      <span>Fill: <strong className="text-white">{det.metrics?.screenFillDegrees}°</strong></span>
                      <span>Off-Centre: <strong className="text-white">{det.metrics?.offCentreDegrees}°</strong></span>
                      <span>Neck: <strong className="text-white">{det.metrics?.neckAngleDegrees}°</strong></span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CanvasErrorBoundary>
    </div>
  );
}
