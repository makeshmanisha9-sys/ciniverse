import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicImages = path.resolve(__dirname, '../../client/public/images');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makePosterSvg({ title, subtitle, accent1, accent2, tag, rating }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#08090D"/>
      <stop offset="50%" stop-color="${accent1}"/>
      <stop offset="100%" stop-color="#08090D"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="48%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#08090D" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#08090D" stop-opacity="0.1"/>
      <stop offset="65%" stop-color="#08090D" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#08090D" stop-opacity="0.98"/>
    </linearGradient>
  </defs>
  <rect width="600" height="900" fill="url(#bg)"/>
  <rect width="600" height="900" fill="url(#glow)"/>
  <circle cx="300" cy="340" r="170" fill="none" stroke="${accent2}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="300" cy="340" r="120" fill="none" stroke="#F5B942" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="8 6"/>
  <path d="M160 520 L300 210 L440 520 Z" fill="${accent2}" fill-opacity="0.18" stroke="#FFFFFF" stroke-opacity="0.22"/>
  <rect width="600" height="900" fill="url(#fade)"/>
  <text x="40" y="730" fill="#F5B942" font-family="Arial, sans-serif" font-size="15" letter-spacing="4">CINEVERSE ORIGINAL</text>
  <text x="40" y="785" fill="#FFFFFF" font-family="Georgia, serif" font-weight="700" font-size="38">${escapeXml(title)}</text>
  <text x="40" y="828" fill="#A5A8B2" font-family="Arial, sans-serif" font-size="18">${escapeXml(subtitle)}</text>
  <line x1="40" y1="854" x2="560" y2="854" stroke="#FFFFFF" stroke-opacity="0.15"/>
  <text x="40" y="878" fill="#A5A8B2" font-family="Arial, sans-serif" font-size="13" letter-spacing="2">DOLBY ATMOS • 4K LASER</text>
</svg>`;
}

function makeBackdropSvg({ title, tagline, accent1, accent2 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#08090D"/>
      <stop offset="45%" stop-color="${accent1}"/>
      <stop offset="100%" stop-color="#11131A"/>
    </linearGradient>
    <radialGradient id="spot" cx="72%" cy="38%" r="52%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#08090D" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <rect width="1600" height="900" fill="url(#spot)"/>
  <g opacity="0.22" stroke="#F5B942" fill="none">
    <circle cx="1150" cy="360" r="280" stroke-width="1.5"/>
    <circle cx="1150" cy="360" r="210" stroke-width="1" stroke-dasharray="10 8"/>
    <line x1="720" y1="0" x2="1450" y2="900" stroke-width="1"/>
  </g>
  <text x="1150" y="375" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.08" font-family="Georgia, serif" font-size="110" font-weight="700">${escapeXml(title)}</text>
  <text x="1150" y="425" text-anchor="middle" fill="#F5B942" fill-opacity="0.18" font-family="Arial, sans-serif" font-size="22" letter-spacing="6">${escapeXml(tagline)}</text>
</svg>`;
}

function makeCinemaSvg({ name, area, color }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#08090D"/>
      <stop offset="60%" stop-color="${color}"/>
      <stop offset="100%" stop-color="#181B24"/>
    </linearGradient>
  </defs>
  <rect width="900" height="520" fill="url(#cbg)"/>
  <rect x="60" y="70" width="780" height="320" rx="16" fill="#08090D" fill-opacity="0.6" stroke="#F5B942" stroke-opacity="0.35"/>
  <path d="M120 350 Q450 280 780 350" stroke="#D71935" stroke-width="5" fill="none"/>
  <rect x="190" y="120" width="520" height="170" rx="8" fill="#11131A" stroke="#FFFFFF" stroke-opacity="0.25"/>
  <text x="450" y="212" text-anchor="middle" fill="#F5B942" font-family="Georgia, serif" font-size="28" letter-spacing="4">CINEVERSE</text>
  <text x="60" y="445" fill="#FFFFFF" font-family="Georgia, serif" font-size="28" font-weight="700">${escapeXml(name)}</text>
  <text x="60" y="480" fill="#A5A8B2" font-family="Arial, sans-serif" font-size="18">${escapeXml(area)} • Chennai</text>
</svg>`;
}

function makeFoodSvg({ title, subtitle, bg1, bg2, icon }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
  <defs>
    <linearGradient id="fbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#11131A"/>
      <stop offset="55%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="#08090D"/>
    </linearGradient>
    <radialGradient id="fglow" cx="50%" cy="45%" r="45%">
      <stop offset="0%" stop-color="${bg2}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#08090D" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="480" height="360" fill="url(#fbg)"/>
  <rect width="480" height="360" fill="url(#fglow)"/>
  <circle cx="240" cy="150" r="84" fill="#181B24" stroke="${bg2}" stroke-opacity="0.65" stroke-width="2.5"/>
  <text x="240" y="172" text-anchor="middle" font-size="68">${icon}</text>
  <text x="240" y="286" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, serif" font-size="24" font-weight="700">${escapeXml(title)}</text>
  <text x="240" y="316" text-anchor="middle" fill="#F5B942" font-family="Arial, sans-serif" font-size="13" letter-spacing="2">${escapeXml(subtitle)}</text>
</svg>`;
}

function makeAvatarSvg(letter, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="100" fill="${bg}"/>
  <circle cx="100" cy="100" r="92" fill="none" stroke="#F5B942" stroke-width="3" stroke-opacity="0.65"/>
  <text x="100" y="122" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, serif" font-size="84" font-weight="700">${escapeXml(letter)}</text>
</svg>`;
}

const postersDir = path.join(publicImages, 'posters');
const backdropsDir = path.join(publicImages, 'backdrops');
const cinemasDir = path.join(publicImages, 'cinemas');
const foodDir = path.join(publicImages, 'food');
const avatarsDir = path.join(publicImages, 'avatars');

[postersDir, backdropsDir, cinemasDir, foodDir, avatarsDir].forEach(ensureDir);

const movies = [
  { slug: 'vettaiyan', title: 'VETTAIYAN', subtitle: 'Shadow Protocol • Tamil / Hindi', accent1: '#3B0A16', accent2: '#D71935', tag: 'IMAX', rating: '8.9', tagline: 'JUSTICE OPERATES IN THE DARK' },
  { slug: 'avengers-doomsday', title: 'AVENGERS: DOOMSDAY', subtitle: 'Action • Adventure • Fantasy', accent1: '#12291E', accent2: '#29C77A', tag: '3D', rating: '9.1', tagline: 'ALL ROADS LEAD TO DOOM' },
  { slug: 'dune-part-three', title: 'DUNE: PART THREE', subtitle: 'Action • Adventure • Drama', accent1: '#38230D', accent2: '#F5B942', tag: 'IMAX', rating: '9.0', tagline: 'THE DESERT REMEMBERS' },
  { slug: 'love-bite', title: 'LOVE BITE', subtitle: 'Comedy • Fantasy • Horror', accent1: '#380E25', accent2: '#FB7185', tag: 'UA16+', rating: '7.9', tagline: 'BITE INTO ROMANCE' },
  { slug: 'mr-bhaarath', title: 'MR BHAARATH', subtitle: 'Action • Comedy • Romantic', accent1: '#2E1E0F', accent2: '#F5B942', tag: 'U', rating: '8.1', tagline: 'CHARM MEETS CHAOS' },
  { slug: 'makkal-kaavalan', title: 'MAKKAL KAAVALAN', subtitle: 'Action • Drama • Thriller', accent1: '#3B0A16', accent2: '#D71935', tag: 'UA16+', rating: '8.3', tagline: 'THE GUARDIAN RISES' },
  { slug: 'arivu', title: 'ARIVU', subtitle: 'Drama • Social • Tamil', accent1: '#132638', accent2: '#38BDF8', tag: 'UA13+', rating: '8.4', tagline: 'TRUTH ILLUMINATES ALL' },
  { slug: 'ramayana', title: 'RAMAYANA', subtitle: 'Action • Adventure • Drama', accent1: '#36210B', accent2: '#F5B942', tag: 'EPIC', rating: '9.2', tagline: 'THE ETERNAL SAGA' },
  { slug: 'deluxe', title: 'DELUXE', subtitle: 'Drama • Comedy • Mystery', accent1: '#271736', accent2: '#A78BFA', tag: 'UA', rating: '7.8', tagline: 'NOIR AT THE SUITE' },
  { slug: 'train', title: 'TRAIN', subtitle: 'Action • Thriller • Tamil', accent1: '#1C222E', accent2: '#EF4444', tag: 'UA16+', rating: '8.0', tagline: 'NEXT STOP: NOWHERE' },
  { slug: '606', title: '606', subtitle: 'Mystery • Thriller', accent1: '#171923', accent2: '#D71935', tag: 'UA16+', rating: '7.7', tagline: 'UNLOCK ROOM 606' },
  { slug: 'aot-tara', title: 'AAKASAMLO OKA TARA', subtitle: 'Drama • Romantic • Telugu', accent1: '#0F223D', accent2: '#F5B942', tag: 'UA13+', rating: '8.5', tagline: 'A STAR IN THE SKY' },
  { slug: 'screenplay', title: 'SCREENPLAY', subtitle: 'Drama • Thriller', accent1: '#2A181D', accent2: '#F43F5E', tag: 'UA', rating: '8.0', tagline: 'EVERY SCENE HAS A TWIST' },
  { slug: 'k3g', title: 'KABHI KHUSHI KABHIE GHAM', subtitle: 'Drama • Family • Classic', accent1: '#361A10', accent2: '#F5B942', tag: 'U', rating: '8.8', tagline: 'IT IS ALL ABOUT LOVING YOUR PARENTS' },
  { slug: 'eetha', title: 'EETHA', subtitle: 'Drama • Musical', accent1: '#172C26', accent2: '#29C77A', tag: 'UA16+', rating: '8.2', tagline: 'ECHOES OF MELODY' },
  { slug: 'vtv', title: 'VINNAITHAANDI VARUVAAYAA', subtitle: 'Drama • Romantic • Tamil', accent1: '#112536', accent2: '#38BDF8', tag: 'UA', rating: '9.0', tagline: 'WILL YOU CROSS THE SKIES FOR ME' },
  { slug: 'you-can-see-everything', title: 'YOU CAN SEE EVERYTHING', subtitle: 'Crime • Documentary', accent1: '#1E242B', accent2: '#EF4444', tag: 'A', rating: '8.1', tagline: 'NOTHING STAYS HIDDEN' },
  { slug: 'hail-mary', title: 'HAIL MARY', subtitle: 'Sci-Fi • Mystery • Drama', accent1: '#0D213B', accent2: '#38BDF8', tag: 'UA16+', rating: '8.7', tagline: 'ONE LAST CHANCE FOR EARTH' },
  { slug: 'godzilla-minus-zero', title: 'GODZILLA MINUS ZERO', subtitle: 'Action • Sci-Fi • Monster', accent1: '#111A2B', accent2: '#60A5FA', tag: 'IMAX', rating: '8.9', tagline: 'FROM ZERO TO TITAN' },
  { slug: 'appakutty', title: 'APPAKUTTY', subtitle: 'Drama • Family • Tamil', accent1: '#2D2112', accent2: '#F5B942', tag: 'U', rating: '8.0', tagline: 'HEART OF CHENNAI' },
  { slug: 'alias-rukmini', title: 'ALIAS RUKMINI', subtitle: 'Drama • Mystery', accent1: '#2D142C', accent2: '#FB7185', tag: 'UA', rating: '7.9', tagline: 'TWO IDENTITIES ONE TRUTH' },
  { slug: 'yeh-prem-mol-liya', title: 'YEH PREM MOL LIYA', subtitle: 'Romance • Drama • Hindi', accent1: '#361322', accent2: '#F43F5E', tag: 'U/A', rating: '7.8', tagline: 'LOVE WORTH EVERY MOMENT' },
  { slug: 'the-weight', title: 'THE WEIGHT', subtitle: 'Adventure • Crime • Drama', accent1: '#261D17', accent2: '#F59E0B', tag: 'A', rating: '8.2', tagline: 'CARRY THE CONSEQUENCE' },
];

for (const m of movies) {
  fs.writeFileSync(path.join(postersDir, `${m.slug}.svg`), makePosterSvg(m));
  fs.writeFileSync(path.join(backdropsDir, `${m.slug}.svg`), makeBackdropSvg(m));
}

const cinemas = [
  { slug: 'luxe-ea', name: 'CINEVERSE Luxe — Express Avenue', area: 'Royapettah', color: '#380C18' },
  { slug: 'palazzo', name: 'CINEVERSE Palazzo — Forum Vijaya', area: 'Vadapalani', color: '#2B2112' },
  { slug: 'phoenix', name: 'CINEVERSE Marina Gold — Phoenix', area: 'Velachery', color: '#132238' },
  { slug: 'heritage', name: 'CINEVERSE Heritage — Sathyam District', area: 'Royapettah', color: '#291729' },
  { slug: 'omr', name: 'CINEVERSE Coastal — OMR Navallur', area: 'OMR Navallur', color: '#122B28' },
];
for (const c of cinemas) {
  fs.writeFileSync(path.join(cinemasDir, `${c.slug}.svg`), makeCinemaSvg(c));
}

const foods = [
  { slug: 'popcorn-salted', title: 'Classic Salted', subtitle: 'DEMO CONCESSION • POPCORN', bg1: '#2E2311', bg2: '#F5B942', icon: '🍿' },
  { slug: 'popcorn-caramel', title: 'Caramel Crunch', subtitle: 'DEMO CONCESSION • POPCORN', bg1: '#3B2312', bg2: '#F59E0B', icon: '🍿' },
  { slug: 'popcorn-cheese', title: 'Cheddar Popcorn', subtitle: 'DEMO CONCESSION • POPCORN', bg1: '#38290E', bg2: '#FBBF24', icon: '🧀' },
  { slug: 'popcorn-tub', title: 'Jumbo Duo Tub', subtitle: 'DEMO CONCESSION • POPCORN', bg1: '#3B101B', bg2: '#D71935', icon: '🍿' },
  { slug: 'combo-couple', title: 'Couple Combo', subtitle: 'DEMO CONCESSION • COMBOS', bg1: '#3A111A', bg2: '#F5B942', icon: '🎬' },
  { slug: 'coke', title: 'Chilled Coke', subtitle: 'DEMO CONCESSION • BEVERAGES', bg1: '#380C12', bg2: '#D71935', icon: '🥤' },
  { slug: 'pepsi', title: 'Sparkling Pepsi', subtitle: 'DEMO CONCESSION • BEVERAGES', bg1: '#0E1F3B', bg2: '#3B82F6', icon: '🥤' },
  { slug: 'sprite', title: 'Frosty Sprite', subtitle: 'DEMO CONCESSION • BEVERAGES', bg1: '#0F2E22', bg2: '#29C77A', icon: '🥤' },
  { slug: 'iced-coffee', title: 'Iced Cold Brew', subtitle: 'DEMO CONCESSION • BEVERAGES', bg1: '#2B1D14', bg2: '#D97706', icon: '🧋' },
  { slug: 'pizza', title: 'Artisan Cheese Pizza', subtitle: 'DEMO CONCESSION • PIZZA', bg1: '#381B10', bg2: '#F97316', icon: '🍕' },
  { slug: 'veg-burger', title: 'Crispy Veg Burger', subtitle: 'DEMO CONCESSION • BURGERS', bg1: '#152E1E', bg2: '#29C77A', icon: '🍔' },
  { slug: 'chicken-burger', title: 'Grilled Chicken Burger', subtitle: 'DEMO CONCESSION • BURGERS', bg1: '#361B12', bg2: '#F59E0B', icon: '🍔' },
  { slug: 'nachos', title: 'Loaded Nachos', subtitle: 'DEMO CONCESSION • SNACKS', bg1: '#33260F', bg2: '#F5B942', icon: '🌮' },
  { slug: 'hotdog', title: 'Classic Hot Dog', subtitle: 'DEMO CONCESSION • SNACKS', bg1: '#381414', bg2: '#EF4444', icon: '🌭' },
  { slug: 'brownie', title: 'Belgian Brownie', subtitle: 'DEMO CONCESSION • DESSERTS', bg1: '#241612', bg2: '#D97706', icon: '🍫' },
];
for (const f of foods) {
  fs.writeFileSync(path.join(foodDir, `${f.slug}.svg`), makeFoodSvg(f));
}

fs.writeFileSync(path.join(avatarsDir, 'aarav.svg'), makeAvatarSvg('A', '#D71935'));
fs.writeFileSync(path.join(avatarsDir, 'admin.svg'), makeAvatarSvg('M', '#1E293B'));

console.log('[ASSETS] Generated all local demo SVG assets in client/public/images/');
