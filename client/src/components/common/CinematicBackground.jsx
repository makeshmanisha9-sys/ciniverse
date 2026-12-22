import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { prefersReducedMotion, supportsWebGL } from '../../utils/webgl';

const CinematicUniverse3D = lazy(() => import('../../three/scenes/CinematicUniverse3D'));

class SilentWebGLBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {}
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function getSceneMode(pathname) {
  if (pathname === '/') return 'home';
  if (/^\/movies(\/|$)/.test(pathname) || /^\/shows\//.test(pathname)) return 'movie_detail';
  if (/^\/seats\//.test(pathname)) return 'seat_selection';
  if (/^\/food-counter\//.test(pathname)) return 'food_counter';
  if (/^\/checkout\//.test(pathname) || /^\/booking-confirmation\//.test(pathname)) return 'checkout';
  return 'default';
}

const SCENE_ATMOSPHERE_STYLES = {
  home: {
    baseGradient:
      'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(19, 22, 38, 0.72), transparent 70%), radial-gradient(ellipse 70% 50% at 85% 90%, rgba(229, 9, 20, 0.14), transparent 65%)',
    fogOne: 'rgba(232, 184, 75, 0.11)',
    fogTwo: 'rgba(229, 9, 20, 0.12)',
    beam: 'linear-gradient(125deg, rgba(232, 184, 75, 0.08) 0%, rgba(229, 9, 20, 0.04) 45%, transparent 78%)',
  },
  movie_detail: {
    baseGradient:
      'radial-gradient(ellipse 85% 55% at 30% 10%, rgba(229, 9, 20, 0.16), transparent 68%), radial-gradient(ellipse 75% 60% at 80% 80%, rgba(232, 184, 75, 0.12), transparent 65%)',
    fogOne: 'rgba(229, 9, 20, 0.14)',
    fogTwo: 'rgba(232, 184, 75, 0.11)',
    beam: 'linear-gradient(118deg, rgba(232, 184, 75, 0.09) 0%, rgba(229, 9, 20, 0.05) 50%, transparent 80%)',
  },
  seat_selection: {
    baseGradient:
      'radial-gradient(ellipse 75% 40% at 50% 6%, rgba(84, 118, 175, 0.16), transparent 65%), radial-gradient(ellipse 90% 35% at 50% 100%, rgba(229, 9, 20, 0.12), transparent 65%)',
    fogOne: 'rgba(92, 126, 182, 0.08)',
    fogTwo: 'rgba(229, 9, 20, 0.09)',
    beam: 'linear-gradient(180deg, rgba(130, 165, 220, 0.06) 0%, transparent 55%)',
  },
  food_counter: {
    baseGradient:
      'radial-gradient(ellipse 85% 55% at 50% 12%, rgba(232, 184, 75, 0.18), transparent 68%), radial-gradient(ellipse 70% 50% at 20% 88%, rgba(229, 9, 20, 0.15), transparent 65%)',
    fogOne: 'rgba(232, 184, 75, 0.16)',
    fogTwo: 'rgba(229, 9, 20, 0.13)',
    beam: 'linear-gradient(130deg, rgba(232, 184, 75, 0.1) 0%, rgba(249, 115, 22, 0.05) 48%, transparent 80%)',
  },
  checkout: {
    baseGradient:
      'radial-gradient(ellipse 80% 55% at 50% 15%, rgba(232, 184, 75, 0.16), transparent 70%), radial-gradient(ellipse 65% 50% at 85% 85%, rgba(232, 184, 75, 0.11), transparent 65%)',
    fogOne: 'rgba(232, 184, 75, 0.15)',
    fogTwo: 'rgba(245, 211, 127, 0.1)',
    beam: 'linear-gradient(122deg, rgba(232, 184, 75, 0.11) 0%, transparent 72%)',
  },
  default: {
    baseGradient:
      'radial-gradient(ellipse 80% 55% at 45% 12%, rgba(24, 28, 46, 0.6), transparent 70%), radial-gradient(ellipse 65% 50% at 85% 85%, rgba(229, 9, 20, 0.11), transparent 65%)',
    fogOne: 'rgba(232, 184, 75, 0.09)',
    fogTwo: 'rgba(229, 9, 20, 0.1)',
    beam: 'linear-gradient(125deg, rgba(232, 184, 75, 0.07) 0%, transparent 75%)',
  },
};

export default function CinematicBackground() {
  const { pathname } = useLocation();
  const { atmosphereBackdrop } = useApp();
  const sceneMode = getSceneMode(pathname);

  const [webGLOk] = useState(() => supportsWebGL());
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const reflectionRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e) => setReducedMotion(e.matches);
    mq?.addEventListener?.('change', onMotionChange);
    return () => {
      window.removeEventListener('resize', onResize);
      mq?.removeEventListener?.('change', onMotionChange);
    };
  }, []);

  // Mouse-driven soft lens light reflection (desktop only, RAF-throttled)
  useEffect(() => {
    if (reducedMotion || isMobile) return;
    let rafId = null;
    let nextX = 50;
    let nextY = 30;

    const applyPosition = () => {
      rafId = null;
      if (reflectionRef.current) {
        reflectionRef.current.style.setProperty('--mx', `${nextX.toFixed(1)}%`);
        reflectionRef.current.style.setProperty('--my', `${nextY.toFixed(1)}%`);
      }
    };

    const onPointerMove = (e) => {
      nextX = (e.clientX / window.innerWidth) * 100;
      nextY = (e.clientY / window.innerHeight) * 100;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyPosition);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, isMobile]);

  const stylePreset = SCENE_ATMOSPHERE_STYLES[sceneMode] || SCENE_ATMOSPHERE_STYLES.default;
  const shouldMount3D = webGLOk && sceneMode !== 'food_counter';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-[#05060a] print:hidden"
    >
      {/* Layer 1: Three.js 3D Cinematic Universe Canvas (paused automatically on Food Counter to reserve full WebGL GPU for FoodCounterScene3D) */}
      {shouldMount3D && (
        <div className="absolute inset-0">
          <SilentWebGLBoundary>
            <Suspense fallback={null}>
              <CinematicUniverse3D
                mode={sceneMode}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </SilentWebGLBoundary>
        </div>
      )}

      {/* Layer 2: Selected Movie Backdrop Visual Layer (Movie Details route) */}
      <AnimatePresence>
        {sceneMode === 'movie_detail' && atmosphereBackdrop && (
          <motion.div
            key={atmosphereBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className="absolute inset-0"
          >
            <img
              src={atmosphereBackdrop}
              alt=""
              className="w-full h-full object-cover opacity-[0.22] blur-[28px] scale-110 saturate-125"
            />
            <div className="absolute inset-0 bg-[#07060b]/55" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 3: Scene-Specific Atmospheric Haze, Smoke & Moving Light Reflections */}
      <div
        className="absolute inset-0 transition-all duration-1000"
        style={{ background: stylePreset.baseGradient }}
      />

      {!reducedMotion && (
        <>
          <div
            className="absolute -top-1/4 -left-1/4 w-[80vw] h-[75vh] rounded-full blur-[110px] animate-cine-fog"
            style={{
              background: `radial-gradient(circle, ${stylePreset.fogOne} 0%, transparent 70%)`,
            }}
          />
          <div
            className="absolute -bottom-1/4 -right-1/4 w-[82vw] h-[75vh] rounded-full blur-[120px] animate-cine-fog-slow"
            style={{
              background: `radial-gradient(circle, ${stylePreset.fogTwo} 0%, transparent 70%)`,
            }}
          />
          <div
            className="hidden sm:block absolute -top-1/3 left-[15%] w-[65vw] h-[110vh] blur-[65px] animate-cine-beam"
            style={{ background: stylePreset.beam }}
          />
        </>
      )}

      {/* Seat Selection Soft Red Aisle Floor Wash (accessible across WebGL & lightweight fallback) */}
      {sceneMode === 'seat_selection' && (
        <div
          className="absolute inset-x-0 bottom-0 h-44 opacity-50"
          style={{
            background:
              'radial-gradient(ellipse 35% 90% at 15% 100%, rgba(229,9,20,0.18), transparent 70%), radial-gradient(ellipse 35% 90% at 85% 100%, rgba(229,9,20,0.18), transparent 70%)',
          }}
        />
      )}

      {/* Layer 4: Mouse-Reactive Cinema Lens Reflection */}
      {!reducedMotion && !isMobile && (
        <div
          ref={reflectionRef}
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            '--mx': '50%',
            '--my': '30%',
            background:
              'radial-gradient(520px circle at var(--mx) var(--my), rgba(232, 184, 75, 0.055), rgba(229, 9, 20, 0.025) 45%, transparent 75%)',
          }}
        />
      )}

      {/* Layer 5: Controlled Readability Vignette & Depth-of-Field Edge Shadow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 100% 95% at 50% 45%, transparent 45%, rgba(4, 4, 8, 0.72) 100%)',
        }}
      />
    </div>
  );
}
