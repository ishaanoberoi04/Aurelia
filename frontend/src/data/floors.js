// Mirror of the 50-floor luxury tower pricing ladder (used immediately on boot
// and synced with /api/floors when the backend is online).

export const TIER_BANDS = [
  {
    min: 1,
    max: 5,
    name: 'Atelier King',
    base: 75,
    step: 5,
    sqft: 760,
    zone: 'Lower Tower',
    tagline: 'Intimate architectural sanctuary wrapped in fluted walnut and matte slate.',
    perks: ['King Platform Bed', 'Grey Matte Spa Bath', 'Soaking Tub & Jacuzzi', 'City-View Balcony'],
    accent: '#d4af37',
  },
  {
    min: 6,
    max: 10,
    name: 'Atelier Deluxe',
    base: 100,
    step: 5,
    sqft: 820,
    zone: 'Lower Tower',
    tagline: 'Elevated proportions with extended bouclé lounge and rain-shower sanctuary.',
    perks: ['Extended Bouclé Lounge', 'Heated Matte Stone Floor', 'Twin Brass Vanity', 'Walk-in Rain Shower'],
    accent: '#dab84d',
  },
  {
    min: 11,
    max: 15,
    name: 'Horizon Corner',
    base: 130,
    step: 10,
    sqft: 910,
    zone: 'Mid Tower',
    tagline: 'Dual-aspect skyline drama framed by bronze mullions and soft cove light.',
    perks: ['Corner Skyline Balcony', 'Linear Ethanol Hearth', 'Hydro-Jet Jacuzzi', 'Espresso Bar'],
    accent: '#e0bf5a',
  },
  {
    min: 16,
    max: 20,
    name: 'Horizon Panoramic',
    base: 180,
    step: 10,
    sqft: 980,
    zone: 'Mid Tower',
    tagline: 'Unbroken horizon glazing where twilight reflects across Nero Marquina marble.',
    perks: ['Panoramic Glass Wall', 'Deep Chromotherapy Tub', '65" Frameless OLED', '24h Butler Call'],
    accent: '#e4c76a',
  },
  {
    min: 21,
    max: 25,
    name: 'Skyline Terrace',
    base: 240,
    step: 10,
    sqft: 1120,
    zone: 'Upper Mid',
    tagline: 'Step beyond the curtain wall onto a private lounge terrace above the avenue.',
    perks: ['Oversized Sky Terrace', 'Curated Wine Credenza', 'Twin Spa Jacuzzi', 'Evening Turndown'],
    accent: '#e9cf7b',
  },
  {
    min: 26,
    max: 30,
    name: 'Skyline Executive',
    base: 310,
    step: 25,
    sqft: 1240,
    zone: 'Upper Mid',
    tagline: 'Tailored for collectors and executives seeking hush above the skyline haze.',
    perks: ['Executive Lounge Sofa', 'Steam & Rain Enclosure', 'Champagne Bar', 'Priority Dining'],
    accent: '#ebd384',
  },
  {
    min: 31,
    max: 35,
    name: 'Sovereign Spa',
    base: 450,
    step: 30,
    sqft: 1380,
    zone: 'High Rise',
    tagline: 'A private wellness residence anchored by an oversized illuminated jacuzzi.',
    perks: ['Private Spa Sanctuary', 'Heated Towel Gallery', 'Chauffeur Arrival', 'Aromatherapy Suite'],
    accent: '#edd88d',
  },
  {
    min: 36,
    max: 40,
    name: 'Sovereign Sky',
    base: 620,
    step: 30,
    sqft: 1520,
    zone: 'High Rise',
    tagline: 'Suspended amid drifting city reflections with bespoke brass sculpture lighting.',
    perks: ['Sky-High Balcony Lounge', 'Artisan Sculpture Bar', 'Full Dressing Suite', 'Late 3 PM Checkout'],
    accent: '#f1df9d',
  },
  {
    min: 41,
    max: 45,
    name: 'Cloud Signature',
    base: 800,
    step: 40,
    sqft: 1750,
    zone: 'Cloud Tier',
    tagline: 'Rarefied quietude with book-matched obsidian marble and gilded ceiling coves.',
    perks: ['Book-Matched Marble Spa', 'Private Sommelier Pairing', 'Soundproof Acoustics', 'Helipad Transfer Option'],
    accent: '#f4e5ae',
  },
  {
    min: 46,
    max: 50,
    name: 'Crown Penthouse',
    base: 1100,
    step: 200,
    sqft: 2400,
    zone: 'The Crown',
    tagline: 'The pinnacle of The Aurelia — gilded architectural mastery above every light.',
    perks: ['Private Crown Balcony', 'Grand Champagne Salon', 'Dedicated Chef & Butler', 'Unlimited Spa Access'],
    accent: '#f8ecc2',
  },
];

export const RESTAURANT_FLOOR = {
  floor: 0,
  label: 'G',
  name: 'Noir Atelier',
  tier: 'Grand Restaurant & Bar',
  price: 240,
  sqft: 6800,
  zone: 'Podium Level',
  elevationFt: 0,
  isRestaurant: true,
  tagline:
    'Double-height marble colonnades, a glowing golden circular bar, candlelit velvet banquettes, and an eleven-course nocturnal tasting menu.',
  perks: ['11-Course Tasting Menu', 'Illuminated Gold Bar', 'Private Glass Wine Vault', 'Live Midnight Piano'],
  accent: '#d4af37',
};

export function generateFloors() {
  const list = [RESTAURANT_FLOOR];
  for (let f = 1; f <= 50; f++) {
    const band = TIER_BANDS.find((b) => f >= b.min && f <= b.max);
    const offset = f - band.min;
    list.push({
      floor: f,
      label: String(f).padStart(2, '0'),
      name: `${band.name} · F${f}`,
      tier: band.name,
      price: band.base + offset * band.step,
      sqft: band.sqft + offset * 12,
      zone: band.zone,
      elevationFt: f * 14,
      isRestaurant: false,
      tagline: band.tagline,
      perks: band.perks,
      accent: band.accent,
      tierIndex: TIER_BANDS.indexOf(band),
    });
  }
  return list;
}

export const FLOORS = generateFloors();

export const DINING_ZONES = [
  { id: 'main', name: 'Main Grand Salon', description: 'Under the sculpted golden chandelier', capacity: 6, surcharge: 0 },
  { id: 'window', name: 'Panoramic Terrace', description: 'Beside the glowing reflecting pool', capacity: 4, surcharge: 35 },
  { id: 'chef', name: "Chef's Tasting Counter", description: 'Front-row to the nocturnal pass', capacity: 3, surcharge: 85 },
  { id: 'alcove', name: 'Private Gold Alcove', description: 'Curtained velvet sanctuary for two–six', capacity: 2, surcharge: 150 },
];

export const TIME_SLOTS = ['17:30', '18:15', '19:00', '19:45', '20:30', '21:15', '22:00', '22:45'];

export function formatCurrency(num) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

// Local deterministic occupancy fallback if backend is offline
export function getLocalBookedDates(floor, year, month) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const booked = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const hash = Math.sin(floor * 131.7 + year * 17.3 + month * 43.1 + d * 19.9) * 10000;
    const frac = hash - Math.floor(hash);
    const threshold = floor >= 46 ? 0.28 : floor >= 30 ? 0.22 : 0.17;
    if (frac < threshold) {
      const mm = String(month).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      booked.push(`${year}-${mm}-${dd}`);
    }
  }
  return booked;
}

