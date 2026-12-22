import { useEffect, useState, useMemo, lazy, Suspense, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Popcorn,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Sparkles,
  Clock,
  Camera,
  Box,
  Volume2,
  ShoppingBag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { foodAPI, sessionsAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import { CUSTOMER_CHARACTER_CONFIG } from '../three/characters/assetConfig';
import { supportsWebGL, prefersReducedMotion } from '../utils/webgl';
import CanvasErrorBoundary from '../components/common/CanvasErrorBoundary';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

const FoodCounterScene3D = lazy(() => import('../three/scenes/FoodCounterScene3D'));

const CATEGORIES = ['All', 'Popcorn', 'Combos', 'Pizza', 'Burgers', 'Snacks', 'Beverages', 'Desserts'];

const STATION_ROTATION = {
  popcorn: -0.75,
  beverage: -0.25,
  pizza: 0.3,
  burger: 0.65,
  snack: 0.1,
  dessert: 0.1,
  lounge: 0.35,
};

export default function FoodCounterPage() {
  const { bookingSessionId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useApp();

  const [session, setSession] = useState(null);
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedSizes, setSelectedSizes] = useState({});
  const [cart, setCart] = useState([]);
  const [sideTab, setSideTab] = useState('menu'); // 'menu' | 'tray' (for compact toggle on small screens, desktop shows both cleanly)
  const [loading, setLoading] = useState(true);
  const [savingCart, setSavingCart] = useState(false);
  const [error, setError] = useState('');

  // 3D Journey & Character state
  const [webGLOk] = useState(() => supportsWebGL());
  const [use3D, setUse3D] = useState(() => supportsWebGL());
  const [startedOrdering, setStartedOrdering] = useState(false);
  const [characterAnim, setCharacterAnim] = useState('walk');
  const [characterTargetPos, setCharacterTargetPos] = useState([-3.2, 0, 2.15]);
  const [characterRotY, setCharacterRotY] = useState(0.85);
  const [speechText, setSpeechText] = useState('');
  const [moodLabel, setMoodLabel] = useState('Arriving');
  const [cameraFocus, setCameraFocus] = useState('lounge');
  const [activePrep, setActivePrep] = useState(null);
  const [preparedItems, setPreparedItems] = useState([]);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(600);

  const animTimeoutRef = useRef(null);

  const loadInitial = async () => {
    setLoading(true);
    setError('');
    try {
      const [sessRes, foodRes] = await Promise.all([
        sessionsAPI.get(bookingSessionId),
        foodAPI.list(),
      ]);
      const sess = sessRes.session;
      setSession(sess);
      setProducts(foodRes.products || []);

      const existingItems = (sess.foodItems || []).map((f) => ({
        productId: f.productId,
        name: f.name,
        size: f.size,
        quantity: f.quantity,
        unitPrice: f.unitPrice,
        image: f.image,
        category: f.category,
      }));
      setCart(existingItems);
      if (existingItems.length > 0) setStartedOrdering(true);
      if (sess.expiresAt) {
        setRemainingSeconds(
          Math.max(0, Math.floor((new Date(sess.expiresAt).getTime() - Date.now()) / 1000))
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, [bookingSessionId]);

  useEffect(() => {
    if (loading || !session) return;
    setCharacterAnim('walk');
    setCharacterTargetPos([-1.15, 0, 1.55]);
    setCharacterRotY(0.35);
    setMoodLabel('Walking In');
    setSpeechText('');

    const timer = setTimeout(() => {
      setCharacterAnim('idle');
      setMoodLabel('Ready');
      setSpeechText(CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.greeting);
    }, prefersReducedMotion() ? 100 : 1400);

    return () => clearTimeout(timer);
  }, [loading, session?._id]);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const triggerCharacterReaction = ({ anim, mood, speech, rotY = 0.35, durationMs = 2600 }) => {
    if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current);
    setCharacterAnim(anim);
    setMoodLabel(mood);
    setSpeechText(speech);
    setCharacterRotY(rotY);

    animTimeoutRef.current = setTimeout(() => {
      setCharacterAnim('idle');
      setCharacterRotY(0.35);
      setMoodLabel('Browsing');
    }, durationMs);
  };

  const syncCartWithServer = async (nextCart) => {
    setSavingCart(true);
    try {
      const payload = nextCart.map((c) => ({
        productId: c.productId,
        size: c.size,
        quantity: c.quantity,
      }));
      const res = await sessionsAPI.updateFood(bookingSessionId, payload);
      setSession(res.session);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingCart(false);
    }
  };

  const handleStartOrdering = () => {
    setStartedOrdering(true);
    triggerCharacterReaction({
      anim: 'happy',
      mood: 'Excited',
      speech: 'Awesome! Pick a category or click any 3D station behind the counter!',
      rotY: 0.15,
    });
  };

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    if (cat === 'Popcorn' || cat === 'Combos') setCameraFocus('popcorn');
    else if (cat === 'Beverages') setCameraFocus('beverage');
    else if (cat === 'Pizza') setCameraFocus('pizza');
    else if (cat === 'Burgers') setCameraFocus('burger');
    else setCameraFocus('lounge');

    if (startedOrdering) {
      triggerCharacterReaction({
        anim: 'thinking',
        mood: 'Thinking',
        speech: CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.thinking,
        rotY: -0.2,
        durationMs: 2000,
      });
    }
  };

  const handleAddProduct = async (product) => {
    setStartedOrdering(true);
    const chosenSize = selectedSizes[product._id] || product.sizes?.[0]?.label || 'Regular';
    const sizeObj =
      product.sizes?.find((s) => s.label === chosenSize) || { label: chosenSize, priceDelta: 0 };
    const unitPrice = product.price + (sizeObj.priceDelta || 0);

    const existingIdx = cart.findIndex(
      (item) => item.productId === product._id && item.size === chosenSize
    );
    let nextCart;
    if (existingIdx >= 0) {
      nextCart = cart.map((item, idx) =>
        idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      nextCart = [
        ...cart,
        {
          productId: product._id,
          name: product.name,
          size: chosenSize,
          quantity: 1,
          unitPrice,
          image: product.image,
          category: product.category,
        },
      ];
    }

    setCart(nextCart);

    const animType = product.animType || 'snack';
    const speech =
      CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS[animType] ||
      CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.snack;

    triggerCharacterReaction({
      anim: 'turn',
      mood: 'Ordered!',
      speech,
      rotY: STATION_ROTATION[animType] ?? 0.2,
      durationMs: 2800,
    });

    setTimeout(() => {
      setCharacterAnim('excited');
      setMoodLabel('Preparing!');
    }, 550);

    if (['popcorn', 'beverage', 'pizza', 'burger'].includes(animType)) {
      setCameraFocus(animType);
    }
    setActivePrep({ id: `${Date.now()}`, name: product.name, animType });

    await syncCartWithServer(nextCart);
  };

  const handleUpdateQty = async (idx, delta) => {
    const target = cart[idx];
    if (!target) return;
    const newQty = target.quantity + delta;
    let nextCart;
    if (newQty <= 0) {
      nextCart = cart.filter((_, i) => i !== idx);
      triggerCharacterReaction({
        anim: 'disappointed',
        mood: 'Removed',
        speech: CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.removed,
        rotY: 0.35,
        durationMs: 2000,
      });
    } else {
      nextCart = cart.map((item, i) => (i === idx ? { ...item, quantity: newQty } : item));
      if (delta > 0) {
        triggerCharacterReaction({
          anim: 'happy',
          mood: 'Added +1',
          speech: `More ${target.name}? Great choice!`,
          rotY: 0.2,
          durationMs: 1800,
        });
      }
    }
    setCart(nextCart);
    await syncCartWithServer(nextCart);
  };

  const handlePrepFinished = (finishedPrep) => {
    setPreparedItems((prev) => [...prev, { uid: finishedPrep.id, ...finishedPrep }]);
    setActivePrep(null);
    setCameraFocus('pickup');
    setTimeout(() => {
      setCameraFocus('lounge');
    }, 1200);
  };

  const handleProceedToCheckout = async () => {
    if (remainingSeconds <= 0) {
      addToast('Your seat hold expired. Please re-select seats.', 'error');
      navigate(`/shows/${session.showId?.movieId?._id || ''}`);
      return;
    }

    if (cart.length > 0) {
      setIsCelebrating(true);
      triggerCharacterReaction({
        anim: 'excited',
        mood: 'Order Ready!',
        speech: CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.completed,
        rotY: 0.35,
        durationMs: 1800,
      });
      await syncCartWithServer(cart);
      setTimeout(() => {
        navigate(`/checkout/${bookingSessionId}`);
      }, prefersReducedMotion() ? 150 : 900);
    } else {
      navigate(`/checkout/${bookingSessionId}`);
    }
  };

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') return products;
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const foodSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  if (loading) return <LoadingScreen label="Entering 3D Concession Lounge..." />;
  if (error || !session) {
    return <ErrorState message={error || 'Booking session not found'} onRetry={loadInitial} />;
  }

  const show = session.showId;
  const ticketSubtotal = session.ticketSubtotal || 0;
  const estConvenience = session.convenienceFee || 0;
  const estTax = Math.round(estConvenience * 0.18 + foodSubtotal * 0.05);
  const estTotal = ticketSubtotal + foodSubtotal + estConvenience + estTax;
  const totalSnackCount = cart.reduce((a, b) => a + b.quantity, 0);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-28 lg:pb-12 space-y-6">
      {/* Minimal Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E8B84B]">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E50914]/20 text-[#E50914] font-bold">
              3D CONCESSION LOUNGE
            </span>
            <span>{show?.cinemaId?.name}</span>
            <span>•</span>
            <span>Seats: {session.seats?.join(', ')}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Snacks & Drinks for {show?.movieId?.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
              remainingSeconds < 120
                ? 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]'
                : 'bg-[#0E1016] border-white/10 text-[#E8B84B]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Hold: {formatTimer(remainingSeconds)}
          </div>

          {webGLOk && (
            <button
              type="button"
              onClick={() => setUse3D((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0E1016] border border-white/10 text-xs font-medium text-white hover:border-[#E8B84B]/50 transition"
            >
              <Box className="w-3.5 h-3.5 text-[#E8B84B]" />
              {use3D ? '2D Mode' : '3D Lounge'}
            </button>
          )}
        </div>
      </header>

      {/* IMMERSIVE 3D STAGE + MODERN SIDE PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: 3D ANIMATED CONCESSION STAGE */}
        <section className="lg:col-span-7 rounded-3xl bg-[#0E1016] border border-white/[0.08] overflow-hidden shadow-cine-card">
          <div className="px-5 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-white">
              <Sparkles className="w-4 h-4 text-[#E8B84B]" />
              <span className="font-semibold">Live 3D Counter</span>
              {activePrep && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#29C77A]/20 text-[#29C77A] text-[11px] font-semibold animate-pulse">
                  Preparing {activePrep.name}...
                </span>
              )}
            </div>

            {use3D && (
              <div className="flex flex-wrap items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-[#9CA3AF] mr-1 hidden sm:inline" />
                {['lounge', 'popcorn', 'beverage', 'pizza', 'burger', 'pickup'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraFocus(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition ${
                      cameraFocus === preset
                        ? 'bg-[#E50914] text-white'
                        : 'text-[#9CA3AF] hover:text-white bg-white/[0.04]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative h-[340px] sm:h-[440px] lg:h-[520px] w-full bg-[#07070A]">
            {use3D ? (
              <CanvasErrorBoundary>
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <LoadingScreen label="Loading 3D character & concession counter..." />
                    </div>
                  }
                >
                  <FoodCounterScene3D
                    characterAnim={characterAnim}
                    characterTargetPos={characterTargetPos}
                    characterRotY={characterRotY}
                    speechText={speechText}
                    moodLabel={moodLabel}
                    activeCategory={activeCategory}
                    onSelectStation={(cat) => handleCategoryChange(cat)}
                    activePrep={activePrep}
                    preparedItems={preparedItems}
                    onPrepFinished={handlePrepFinished}
                    cameraFocus={cameraFocus}
                    isCelebrating={isCelebrating}
                  />
                </Suspense>
              </CanvasErrorBoundary>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                <Popcorn className="w-12 h-12 text-[#E8B84B]" />
                <h2 className="font-display text-2xl text-white">CINEVERSE Snack Counter (2D)</h2>
                <p className="text-sm text-[#9CA3AF] max-w-md">
                  {speechText || CUSTOMER_CHARACTER_CONFIG.SPEECH_PRESETS.greeting}
                </p>
              </div>
            )}

            <AnimatePresence>
              {!startedOrdering && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20"
                >
                  <button
                    type="button"
                    onClick={handleStartOrdering}
                    className="px-6 py-3 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-sm font-semibold shadow-cine-glow border border-[#E8B84B]/50 inline-flex items-center gap-2 transition"
                  >
                    <Volume2 className="w-4 h-4 text-[#E8B84B]" />
                    Start Ordering Snacks
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* RIGHT: MODERN FLOATING GLASSMORPHISM SIDE PANEL (MENU + CART) */}
        <aside className="lg:col-span-5 rounded-3xl glass-panel p-5 space-y-5 shadow-cine-card">
          {/* Panel Mode Switcher + Sync Indicator */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5 bg-[#07070A] p-1 rounded-full border border-white/10">
              <button
                type="button"
                onClick={() => setSideTab('menu')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                  sideTab === 'menu' ? 'bg-[#E50914] text-white' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                Menu
              </button>
              <button
                type="button"
                onClick={() => setSideTab('tray')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                  sideTab === 'tray' ? 'bg-[#E50914] text-white' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Order Tray ({totalSnackCount})
              </button>
            </div>

            {savingCart && <span className="text-[11px] text-[#E8B84B]">Syncing...</span>}
          </div>

          {sideTab === 'menu' ? (
            <div className="space-y-4">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      activeCategory === cat
                        ? 'bg-white text-[#07070A] font-semibold'
                        : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Scrollable Modern Product List */}
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {filteredProducts.map((product) => {
                  const currentSize =
                    selectedSizes[product._id] || product.sizes?.[0]?.label || 'Regular';
                  const sizeObj =
                    product.sizes?.find((s) => s.label === currentSize) || { priceDelta: 0 };
                  const displayPrice = product.price + (sizeObj.priceDelta || 0);

                  return (
                    <article
                      key={product._id}
                      className="p-3.5 rounded-2xl bg-[#07070A]/80 border border-white/[0.06] hover:border-white/15 transition space-y-2.5"
                    >
                      <div className="flex gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#0E1016]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase tracking-wider text-[#E8B84B] font-semibold">
                              {product.category}
                            </span>
                            <span
                              className={`w-2 h-2 rounded-full ${
                                product.isVeg ? 'bg-[#29C77A]' : 'bg-[#EF4444]'
                              }`}
                            />
                          </div>
                          <h3 className="font-display text-sm font-bold text-white truncate">
                            {product.name}
                          </h3>
                          <p className="text-[11px] text-[#9CA3AF] line-clamp-1">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1">
                          {(product.sizes || []).map((s) => (
                            <button
                              key={s.label}
                              type="button"
                              onClick={() =>
                                setSelectedSizes((prev) => ({ ...prev, [product._id]: s.label }))
                              }
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition ${
                                currentSize === s.label
                                  ? 'bg-[#E8B84B] text-[#07070A] font-bold'
                                  : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white'
                              }`}
                            >
                              {s.label}
                              {s.priceDelta > 0 ? ` +₹${s.priceDelta}` : ''}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2.5 ml-auto">
                          <span className="text-sm font-bold text-white">₹{displayPrice}</span>
                          <button
                            type="button"
                            onClick={() => handleAddProduct(product)}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#9CA3AF]">
                  Your snack tray is empty. Switch to Menu to add snacks!
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="p-3.5 rounded-2xl bg-[#07070A]/80 border border-white/[0.06] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        {item.size} • ₹{item.unitPrice} each
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => handleUpdateQty(idx, -1)}
                        className="w-6 h-6 rounded-full bg-white/[0.06] flex items-center justify-center text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => handleUpdateQty(idx, 1)}
                        className="w-6 h-6 rounded-full bg-white/[0.06] flex items-center justify-center text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => handleUpdateQty(idx, -item.quantity)}
                        className="p-1 text-[#9CA3AF] hover:text-[#EF4444]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Persistent Order Footer */}
          <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs">
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Tickets ({session.seats?.length || 0})</span>
              <span className="text-white">₹{ticketSubtotal}</span>
            </div>
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Snacks ({totalSnackCount})</span>
              <span className="text-white">₹{foodSubtotal}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-white pt-1">
              <span>Combined Total</span>
              <span className="text-[#E8B84B]">₹{estTotal}</span>
            </div>

            <button
              type="button"
              onClick={handleProceedToCheckout}
              className="w-full py-3.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-sm font-semibold shadow-cine-glow inline-flex items-center justify-center gap-2 transition mt-1"
            >
              {cart.length > 0 ? 'Confirm Snacks & Checkout' : 'Skip Snacks & Checkout'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <Link
              to={`/seats/${show?._id}`}
              className="block text-center text-xs text-[#9CA3AF] hover:text-white pt-1"
            >
              ← Modify Seats
            </Link>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Summary */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 glass-panel border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#9CA3AF]">
            {session.seats?.length} seats + {totalSnackCount} snacks
          </p>
          <p className="text-base font-bold text-[#E8B84B]">₹{estTotal}</p>
        </div>
        <button
          type="button"
          onClick={handleProceedToCheckout}
          className="px-5 py-2.5 rounded-full bg-[#E50914] text-white text-xs font-semibold shadow-cine-glow"
        >
          Checkout →
        </button>
      </div>
    </div>
  );
}
