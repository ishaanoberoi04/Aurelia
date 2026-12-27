const { readStore } = require('../data/store');
const { TIME_SLOTS, findDiningZone } = require('../data/catalog');

function expandDateRange(checkIn, checkOut) {
  const dates = [];
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || end - start > 60 * 86400000) {
    return dates;
  }
  const cursor = new Date(start);
  while (cursor < end && dates.length < 60) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function getSeededBookedDates(floor, year, month) {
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

function getFloorAvailability(floorNum, monthParam) {
  const now = new Date();
  const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthParam || fallback));
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) : now.getMonth() + 1;
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;

  const seeded = getSeededBookedDates(floorNum, year, month);
  const store = readStore();
  const guestBooked = [];

  for (const booking of store.roomBookings) {
    if (booking.floor !== floorNum) continue;
    for (const dateStr of expandDateRange(booking.checkIn, booking.checkOut)) {
      if (dateStr.startsWith(monthKey)) guestBooked.push(dateStr);
    }
  }

  return {
    floor: floorNum,
    month: monthKey,
    bookedDates: Array.from(new Set([...seeded, ...guestBooked])).sort(),
  };
}

function getRestaurantSlots(date, zoneId) {
  const zone = findDiningZone(zoneId);
  const store = readStore();

  const slots = TIME_SLOTS.map((time, idx) => {
    const seedChar = date.charCodeAt(8) || 1;
    const hash = Math.sin(seedChar * 17 + idx * 31 + zone.id.charCodeAt(0) * 13) * 1000;
    const seededTaken = Math.floor((hash - Math.floor(hash)) * Math.min(zone.capacity, 3));
    const userTaken = store.restaurantReservations.filter(
      (r) => r.date === date && r.zone === zone.id && r.time === time
    ).length;
    const remaining = Math.max(0, zone.capacity - seededTaken - userTaken);
    return { time, remaining, available: remaining > 0 };
  });

  return { date, zone, slots };
}

module.exports = {
  expandDateRange,
  getFloorAvailability,
  getRestaurantSlots,
};

