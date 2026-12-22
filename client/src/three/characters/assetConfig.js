/**
 * CINEVERSE 3D Character Asset Integration Configuration
 * ------------------------------------------------------
 * The default character `/models/cineverse_customer.glb` is a rigged GLB model
 * containing named AnimationClips for every Food Counter interaction state.
 *
 * To swap in a custom Blender/Mixamo character GLB:
 * 1. Export your rigged character as a compressed binary `.glb` into `client/public/models/`.
 * 2. Update `MODEL_URL` below.
 * 3. Map your GLB's AnimationClip names in `CLIP_MAP` to the 7 required emotional/action states.
 */
export const CUSTOMER_CHARACTER_CONFIG = {
  MODEL_URL: '/models/cineverse_customer.glb',
  SCALE: 0.92,
  CLIP_MAP: {
    idle: 'Idle',
    walk: 'Walk',
    turn: 'Turn',
    happy: 'Happy',
    excited: 'Excited',
    thinking: 'Thinking',
    disappointed: 'Disappointed',
  },
  SPEECH_PRESETS: {
    greeting: 'Hey! The movie is almost here. Shall we grab something delicious?',
    popcorn: 'Popcorn is a must-have! Freshly popped coming right up!',
    beverage: 'Great choice! Nothing beats an ice-cold drink with cinema snacks.',
    pizza: 'Artisan cheese pizza? Now you are talking!',
    burger: 'Ooh, a freshly grilled cinema burger! Should we get a drink too?',
    snack: 'Great pick! That pairs wonderfully with the big screen.',
    dessert: 'Sweet finale! Warm brownie on the way!',
    removed: 'Aww, changed your mind? Let us pick something even tastier!',
    thinking: 'Hmm... caramel popcorn or loaded nachos? Take your time!',
    completed: 'Awesome! Your movie snacks are ready to go!',
  },
};
