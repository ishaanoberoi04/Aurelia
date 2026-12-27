const { TOTAL_FLOORS, TASTING_MENU_PRICE } = require('../config/env');

const TIER_BANDS = [
  { min: 1, max: 5, name: 'Atelier King', base: 75, step: 5, sqft: 760, zone: 'Lower Tower' },
  { min: 6, max: 10, name: 'Atelier Deluxe', base: 100, step: 5, sqft: 820, zone: 'Lower Tower' },
  { min: 11, max: 15, name: 'Horizon Corner', base: 130, step: 10, sqft: 910, zone: 'Mid Tower' },
  { min: 16, max: 20, name: 'Horizon Panoramic', base: 180, step: 10, sqft: 980, zone: 'Mid Tower' },
  { min: 21, max: 25, name: 'Skyline Terrace', base: 240, step: 10, sqft: 1120, zone: 'Upper Mid' },
  { min: 26, max: 30, name: 'Skyline Executive', base: 310, step: 25, sqft: 1240, zone: 'Upper Mid' },
  { min: 31, max: 35, name: 'Sovereign Spa', base: 450, step: 30, sqft: 1380, zone: 'High Rise' },
  { min: 36, max: 40, name: 'Sovereign Sky', base: 620, step: 30, sqft: 1520, zone: 'High Rise' },
  { min: 41, max: 45, name: 'Cloud Signature', base: 800, step: 40, sqft: 1750, zone: 'Cloud Tier' },
  { min: 46, max: 50, name: 'Crown Penthouse', base: 1100, step: 200, sqft: 2400, zone: 'The Crown' },
];

const DINING_ZONES = [
  { id: 'main', name: 'Main Grand Salon', capacity: 6, surcharge: 0 },
  { id: 'window', name: 'Panoramic Terrace', capacity: 4, surcharge: 35 },
  { id: 'chef', name: "Chef's Tasting Counter", capacity: 3, surcharge: 85 },
  { id: 'alcove', name: 'Private Gold Alcove', capacity: 2, surcharge: 150 },
];

const TIME_SLOTS = ['17:30', '18:15', '19:00', '19:45', '20:30', '21:15', '22:00', '22:45'];

function buildFloorsCatalog() {
  const floors = [
    {
      floor: 0,
      label: 'G',
      name: 'Noir Atelier',
      tier: 'Grand Restaurant & Bar',
      price: TASTING_MENU_PRICE,
      sqft: 6800,
      zone: 'Podium Level',
      elevationFt: 0,
      isRestaurant: true,
    },
  ];

  for (let f = 1; f <= TOTAL_FLOORS; f++) {
    const band = TIER_BANDS.find((b) => f >= b.min && f <= b.max);
    const offset = f - band.min;
    floors.push({
      floor: f,
      label: String(f).padStart(2, '0'),
      name: `${band.name} ${f}`,
      tier: band.name,
      price: band.base + offset * band.step,
      sqft: band.sqft + offset * 12,
      zone: band.zone,
      elevationFt: f * 14,
      isRestaurant: false,
    });
  }

  return floors;
}

const FLOORS = buildFloorsCatalog();

function findFloorByNumber(floorNum) {
  return FLOORS.find((f) => f.floor === floorNum) || null;
}

function findDiningZone(zoneId) {
  return DINING_ZONES.find((z) => z.id === zoneId) || DINING_ZONES[0];
}

module.exports = {
  TIER_BANDS,
  FLOORS,
  DINING_ZONES,
  TIME_SLOTS,
  findFloorByNumber,
  findDiningZone,
};

