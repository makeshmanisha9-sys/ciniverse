import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Cinema from '../models/Cinema.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import FoodProduct from '../models/FoodProduct.js';
import Coupon from '../models/Coupon.js';
import AudioProfile from '../models/AudioProfile.js';
import MovieSourceService from '../services/MovieSourceService.js';

function buildSeatLayout({ rows = 9, seatsPerRow = 14, includeRecliners = true }) {
  const seats = [];
  const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < rows; r++) {
    const rowLabel = rowLetters[r];
    let category = 'standard';
    if (r >= rows - 1 && includeRecliners) {
      category = 'recliner';
    } else if (r >= Math.floor(rows * 0.45)) {
      category = 'premium';
    }

    for (let c = 0; c < seatsPerRow; c++) {
      let seatCategory = category;
      if (r === 0 && (c === 0 || c === seatsPerRow - 1)) {
        seatCategory = 'accessible';
      }
      seats.push({
        seatId: `${rowLabel}${c + 1}`,
        row: rowLabel,
        rowIndex: r,
        colIndex: c,
        number: c + 1,
        category: seatCategory,
        isAisleAfter: c === 2 || c === seatsPerRow - 4,
        isBlocked: false,
      });
    }
  }
  return seats;
}

export async function ensureAudioProfilesForScreens() {
  const screens = await Screen.find().populate('cinemaId');
  let createdCount = 0;
  for (let i = 0; i < screens.length; i++) {
    const scr = screens[i];
    const existing = await AudioProfile.findOne({ screenId: scr._id });
    if (existing) continue;

    const isImax = scr.formats?.includes('IMAX');
    const isEven = i % 2 === 0;
    await AudioProfile.create({
      cinemaId: scr.cinemaId?._id || scr.cinemaId,
      screenId: scr._id,
      audioFormat: isImax ? 'IMAX 12-Channel' : isEven ? 'Dolby Atmos' : 'Dolby 7.1',
      speakerConfiguration: isImax
        ? '12-Channel IMAX Precision Point-Source + Dual Sub-Bass'
        : isEven
          ? '64-Channel Dolby Atmos Overhead + Tri-Amped L/C/R Screen Array'
          : 'Estimated 7.1 Surround Array',
      surroundConfiguration: 'Left, Right & Rear Surround Wall Arrays (estimated spacing)',
      subwooferConfiguration: 'Dual Front-Stage Subwoofers',
      acousticReferenceZone: {
        idealRowRatio: 0.64,
        idealColRatio: 0.5,
        surroundClearanceMeters: 1.6,
      },
      calibrationData: isEven
        ? {
            referenceSplDb: 85,
            crossoverHz: 80,
            calibratedOn: '2026-12-01',
            notes: 'Demo reference calibration profile',
          }
        : null,
      source: isEven
        ? 'CINEVERSE Demo Auditorium Acoustic Profile'
        : 'Estimated geometry (unverified calibration)',
      verified: isEven,
    });
    createdCount += 1;
  }
  return createdCount;
}

export async function ensureChennaiSnapshotSync() {
  const snapshotCount = await Movie.countDocuments({
    title: { $in: ['Avengers: Doomsday', 'Dune: Part Three', 'Vinnaithaandi Varuvaayaa'] },
  });
  await ensureAudioProfilesForScreens();
  if (snapshotCount < 3) {
    await MovieSourceService.synchronizeMovies({ mode: 'snapshot_seed' });
  }
}

export async function seedDatabase({ force = false } = {}) {
  const existingCinemas = await Cinema.countDocuments();
  if (existingCinemas > 0 && !force) {
    await ensureChennaiSnapshotSync();
    return { seeded: false, message: 'Database verified & snapshot/audio profiles ensured' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Movie.deleteMany({}),
      Cinema.deleteMany({}),
      Screen.deleteMany({}),
      Show.deleteMany({}),
      AudioProfile.deleteMany({}),
      FoodProduct.deleteMany({}),
      Coupon.deleteMany({}),
    ]);
  }

  // 1. Users (Demo Customer + Admin)
  const customerHash = await bcrypt.hash('Cineverse@123', 10);
  const adminHash = await bcrypt.hash('Admin@123', 10);

  const [demoCustomer] = await User.create([
    {
      name: 'Aarav Krishnan',
      email: 'aarav@cineverse.demo',
      passwordHash: customerHash,
      role: 'user',
      preferredCity: 'Chennai',
      phone: '+91 98400 11223',
      profileImage: '/images/avatars/aarav.svg',
    },
    {
      name: 'Meera Sundaram (Admin)',
      email: 'admin@cineverse.demo',
      passwordHash: adminHash,
      role: 'admin',
      preferredCity: 'Chennai',
      phone: '+91 98400 99000',
      profileImage: '/images/avatars/admin.svg',
    },
  ]);

  // 2. Chennai Cinemas & Screens
  const cinemaSpecs = [
    {
      name: 'CINEVERSE Luxe — Express Avenue',
      area: 'Royapettah',
      address: 'Express Avenue Mall, Whites Road, Royapettah, Chennai 600014',
      city: 'Chennai',
      description:
        'Flagship luxury multiplex featuring curved IMAX laser projection, signature velvet recliners, and our interactive 3D Gourmet Concession Lounge.',
      image: '/images/cinemas/luxe-ea.svg',
      coordinates: { lat: 13.0587, lng: 80.2641 },
      facilities: ['IMAX Laser', 'Dolby Atmos', 'Valet Parking', '3D Food Lounge', 'Wheelchair Access', 'Recliners'],
      parkingAvailable: true,
      foodAvailable: true,
      formats: ['2D', '3D', 'IMAX'],
    },
    {
      name: 'CINEVERSE Palazzo — Forum Vijaya',
      area: 'Vadapalani',
      address: 'Forum Vijaya Mall, Arcot Road, Vadapalani, Chennai 600026',
      city: 'Chennai',
      description:
        'Inspired by grand European cinema palaces with dual-laser 3D auditoriums, crystal acoustics, and artisanal caramel popcorn counters.',
      image: '/images/cinemas/palazzo.svg',
      coordinates: { lat: 13.0499, lng: 80.2096 },
      facilities: ['Dolby Atmos', '4K Projection', 'Mall Parking', 'Gourmet Cafe', 'Wheelchair Access'],
      parkingAvailable: true,
      foodAvailable: true,
      formats: ['2D', '3D'],
    },
    {
      name: 'CINEVERSE Marina Gold — Phoenix',
      area: 'Velachery',
      address: 'Phoenix Marketcity, Velachery Main Road, Chennai 600042',
      city: 'Chennai',
      description:
        'South Chennai’s premier IMAX & 4DX destination with extra-wide legroom, acoustic isolation, and express QR food pickup.',
      image: '/images/cinemas/phoenix.svg',
      coordinates: { lat: 12.9916, lng: 80.2167 },
      facilities: ['IMAX', '4DX', 'Dolby Atmos', 'Valet Parking', 'Lounge Seating', 'Food Court'],
      parkingAvailable: true,
      foodAvailable: true,
      formats: ['2D', '3D', 'IMAX', '4DX'],
    },
    {
      name: 'CINEVERSE Heritage — Sathyam District',
      area: 'Royapettah',
      address: '8 Thiruvika Road, Peters Rd Junction, Royapettah, Chennai 600014',
      city: 'Chennai',
      description:
        'Beloved cinephile landmark reimagined with boutique 4K RGB laser projection, immaculate sightlines, and legendary seasoned popcorn.',
      image: '/images/cinemas/heritage.svg',
      coordinates: { lat: 13.0558, lng: 80.2603 },
      facilities: ['4K RGB Laser', 'Dolby Atmos', 'Artisan Popcorn Bar', 'Parking', 'Wheelchair Access'],
      parkingAvailable: true,
      foodAvailable: true,
      formats: ['2D', '3D'],
    },
    {
      name: 'CINEVERSE Coastal — OMR Navallur',
      area: 'OMR Navallur',
      address: 'Marina Mall, Old Mahabalipuram Road, Navallur, Chennai 600130',
      city: 'Chennai',
      description:
        'Modern IT-corridor multiplex with spacious recliner rows, EV charging bays, and rapid concession counter service.',
      image: '/images/cinemas/omr.svg',
      coordinates: { lat: 12.8458, lng: 80.2265 },
      facilities: ['Dolby 7.1', 'EV Charging', 'Parking', 'Food Lounge', 'Recliners'],
      parkingAvailable: true,
      foodAvailable: true,
      formats: ['2D', '3D'],
    },
  ];

  for (const spec of cinemaSpecs) {
    const cinema = await Cinema.create(spec);
    const screen1Seats = buildSeatLayout({ rows: 9, seatsPerRow: 14, includeRecliners: true });
    const screen2Seats = buildSeatLayout({ rows: 8, seatsPerRow: 12, includeRecliners: true });

    const screen1 = await Screen.create({
      cinemaId: cinema._id,
      name: spec.formats.includes('IMAX') ? 'Audi 1 • IMAX Laser' : 'Audi 1 • Grand Prime',
      formats: spec.formats,
      rows: 9,
      seatsPerRow: 14,
      seats: screen1Seats,
      dimensions: {
        widthMeters: 20,
        depthMeters: 24,
        screenWidthMeters: 16,
        screenHeightMeters: 7.0,
        screenCenterHeightMeters: 3.8,
        firstRowDistanceMeters: 5.0,
        rowSpacingMeters: 1.2,
        seatSpacingMeters: 0.74,
        elevationPerRowMeters: 0.38,
        eyeHeightMeters: 1.15,
        isEstimatedDemo: true,
      },
    });

    const screen2 = await Screen.create({
      cinemaId: cinema._id,
      name: 'Audi 2 • Atmos Lounge',
      formats: ['2D', '3D'],
      rows: 8,
      seatsPerRow: 12,
      seats: screen2Seats,
      dimensions: {
        widthMeters: 16,
        depthMeters: 20,
        screenWidthMeters: 12.5,
        screenHeightMeters: 5.6,
        screenCenterHeightMeters: 3.2,
        firstRowDistanceMeters: 4.4,
        rowSpacingMeters: 1.12,
        seatSpacingMeters: 0.72,
        elevationPerRowMeters: 0.34,
        eyeHeightMeters: 1.15,
        isEstimatedDemo: true,
      },
    });

    cinema.screens = [screen1._id, screen2._id];
    await cinema.save();
  }

  await ensureAudioProfilesForScreens();

  // 3. Synchronize initial dated 22-title Chennai movie snapshot & auto-generate demo shows
  await MovieSourceService.synchronizeMovies({ mode: 'snapshot_seed' });
  const seededMovies = await Movie.find().limit(2);
  if (seededMovies.length) {
    demoCustomer.favorites = seededMovies.map((m) => m._id);
    await demoCustomer.save();
  }

  // 4. Food Products
  await FoodProduct.create([
    {
      name: 'Classic Salted Popcorn',
      category: 'Popcorn',
      description: 'Freshly popped golden butterfly kernels tossed with sea-salt butter.',
      image: '/images/food/popcorn-salted.svg',
      price: 220,
      sizes: [
        { label: 'Regular', priceDelta: 0 },
        { label: 'Large', priceDelta: 70 },
        { label: 'Jumbo Tub', priceDelta: 130 },
      ],
      animType: 'popcorn',
      isVeg: true,
      calories: 320,
      stock: 150,
      isDemo: true,
    },
    {
      name: 'Caramel Popcorn',
      category: 'Popcorn',
      description: 'Hand-glazed Madagascar vanilla caramel crunch popcorn.',
      image: '/images/food/popcorn-caramel.svg',
      price: 260,
      sizes: [
        { label: 'Regular', priceDelta: 0 },
        { label: 'Large', priceDelta: 80 },
      ],
      animType: 'popcorn',
      isVeg: true,
      calories: 410,
      stock: 120,
      isDemo: true,
    },
    {
      name: 'Cheese Popcorn',
      category: 'Popcorn',
      description: 'Rich aged cheddar dusted over warm cinema popcorn.',
      image: '/images/food/popcorn-cheese.svg',
      price: 250,
      sizes: [
        { label: 'Regular', priceDelta: 0 },
        { label: 'Large', priceDelta: 75 },
      ],
      animType: 'popcorn',
      isVeg: true,
      calories: 380,
      stock: 120,
      isDemo: true,
    },
    {
      name: 'Large Popcorn Tub',
      category: 'Popcorn',
      description: 'Half-salted, half-caramel duo sharing tub for the big screen.',
      image: '/images/food/popcorn-tub.svg',
      price: 360,
      sizes: [
        { label: 'Tub (2.2L)', priceDelta: 0 },
        { label: 'Collector Tin', priceDelta: 110 },
      ],
      animType: 'popcorn',
      isVeg: true,
      calories: 640,
      stock: 90,
      isDemo: true,
    },
    {
      name: 'Blockbuster Couple Combo',
      category: 'Combos',
      description: '1 Large Caramel/Salted Popcorn Tub + 2 Chilled Beverages.',
      image: '/images/food/combo-couple.svg',
      price: 490,
      sizes: [
        { label: 'Standard Combo', priceDelta: 0 },
        { label: 'Loaded + Nachos', priceDelta: 140 },
      ],
      animType: 'popcorn',
      isVeg: true,
      calories: 780,
      stock: 80,
      isDemo: true,
    },
    {
      name: 'Coke',
      category: 'Beverages',
      description: 'Ice-cold fountain Coca-Cola served over crystal ice cubes.',
      image: '/images/food/coke.svg',
      price: 130,
      sizes: [
        { label: 'Regular (350ml)', priceDelta: 0 },
        { label: 'Large (550ml)', priceDelta: 40 },
      ],
      animType: 'beverage',
      isVeg: true,
      calories: 140,
      stock: 200,
      isDemo: true,
    },
    {
      name: 'Pepsi',
      category: 'Beverages',
      description: 'Chilled sparkling Pepsi with citrus mist.',
      image: '/images/food/pepsi.svg',
      price: 130,
      sizes: [
        { label: 'Regular (350ml)', priceDelta: 0 },
        { label: 'Large (550ml)', priceDelta: 40 },
      ],
      animType: 'beverage',
      isVeg: true,
      calories: 145,
      stock: 200,
      isDemo: true,
    },
    {
      name: 'Sprite',
      category: 'Beverages',
      description: 'Crisp lemon-lime refresher poured chilled.',
      image: '/images/food/sprite.svg',
      price: 130,
      sizes: [
        { label: 'Regular (350ml)', priceDelta: 0 },
        { label: 'Large (550ml)', priceDelta: 40 },
      ],
      animType: 'beverage',
      isVeg: true,
      calories: 130,
      stock: 180,
      isDemo: true,
    },
    {
      name: 'Iced Coffee',
      category: 'Beverages',
      description: 'Single-origin Chikmagalur cold brew over milk & ice.',
      image: '/images/food/iced-coffee.svg',
      price: 190,
      sizes: [
        { label: 'Regular', priceDelta: 0 },
        { label: 'Tall Caramel', priceDelta: 50 },
      ],
      animType: 'beverage',
      isVeg: true,
      calories: 165,
      stock: 110,
      isDemo: true,
    },
    {
      name: 'Cheese Pizza',
      category: 'Pizza',
      description: 'Stone-baked artisanal crust with San Marzano sauce & mozzarella.',
      image: '/images/food/pizza.svg',
      price: 340,
      sizes: [
        { label: 'Personal 7"', priceDelta: 0 },
        { label: 'Medium 10"', priceDelta: 150 },
      ],
      animType: 'pizza',
      isVeg: true,
      calories: 540,
      stock: 70,
      isDemo: true,
    },
    {
      name: 'Veg Burger',
      category: 'Burgers',
      description: 'Crispy herb-spiced patty, melted cheddar, lettuce & smoky chipotle aioli.',
      image: '/images/food/veg-burger.svg',
      price: 230,
      sizes: [
        { label: 'Single Patty', priceDelta: 0 },
        { label: 'Double Cheese', priceDelta: 70 },
      ],
      animType: 'burger',
      isVeg: true,
      calories: 460,
      stock: 85,
      isDemo: true,
    },
    {
      name: 'Chicken Burger',
      category: 'Burgers',
      description: 'Flame-grilled buttermilk chicken fillet, brioche bun & garlic mayo.',
      image: '/images/food/chicken-burger.svg',
      price: 270,
      sizes: [
        { label: 'Single Fillet', priceDelta: 0 },
        { label: 'Double Fillet', priceDelta: 90 },
      ],
      animType: 'burger',
      isVeg: false,
      calories: 520,
      stock: 85,
      isDemo: true,
    },
    {
      name: 'Nachos',
      category: 'Snacks',
      description: 'Warm corn tortilla chips with jalapeno cheese sauce & fresh salsa.',
      image: '/images/food/nachos.svg',
      price: 240,
      sizes: [
        { label: 'Regular Tray', priceDelta: 0 },
        { label: 'Supreme Platter', priceDelta: 80 },
      ],
      animType: 'snack',
      isVeg: true,
      calories: 390,
      stock: 110,
      isDemo: true,
    },
    {
      name: 'Hot Dog',
      category: 'Snacks',
      description: 'Grilled gourmet sausage in toasted roll with caramelized onions & mustard.',
      image: '/images/food/hotdog.svg',
      price: 220,
      sizes: [
        { label: 'Classic', priceDelta: 0 },
        { label: 'Chilli Cheese', priceDelta: 60 },
      ],
      animType: 'snack',
      isVeg: false,
      calories: 370,
      stock: 75,
      isDemo: true,
    },
    {
      name: 'Brownie',
      category: 'Desserts',
      description: 'Warm 70% Belgian dark chocolate fudge brownie with roasted walnuts.',
      image: '/images/food/brownie.svg',
      price: 180,
      sizes: [
        { label: 'Single Slice', priceDelta: 0 },
        { label: 'With Vanilla Scoop', priceDelta: 60 },
      ],
      animType: 'dessert',
      isVeg: true,
      calories: 340,
      stock: 90,
      isDemo: true,
    },
  ]);

  // 5. Coupons
  const futureDate = new Date(Date.now() + 180 * 86400000);
  await Coupon.create([
    {
      code: 'CINEFIRST',
      description: '20% off up to ₹150 on your first CINEVERSE booking',
      discountType: 'percentage',
      discountValue: 20,
      minAmount: 200,
      maxDiscount: 150,
      expiryDate: futureDate,
      usageLimit: 5000,
      active: true,
    },
    {
      code: 'CHENNAI100',
      description: 'Flat ₹100 off on orders above ₹500',
      discountType: 'flat',
      discountValue: 100,
      minAmount: 500,
      maxDiscount: 100,
      expiryDate: futureDate,
      usageLimit: 5000,
      active: true,
    },
    {
      code: 'SNACK50',
      description: 'Flat ₹50 off on snack-inclusive bookings above ₹350',
      discountType: 'flat',
      discountValue: 50,
      minAmount: 350,
      maxDiscount: 50,
      expiryDate: futureDate,
      usageLimit: 5000,
      active: true,
    },
  ]);

  return { seeded: true, message: 'CINEVERSE Chennai 22-title snapshot & audio profiles seeded' };
}
