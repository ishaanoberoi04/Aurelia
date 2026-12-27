const { TAX_RATE, TASTING_MENU_PRICE, TOTAL_FLOORS } = require('../config/env');
const { findFloorByNumber, findDiningZone } = require('../data/catalog');
const { readStore, writeStore, generateConfirmationCode } = require('../data/store');
const { expandDateRange } = require('./availabilityService');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function createRoomBooking(payload) {
  const { floor, checkIn, checkOut, guests = 2, guestName, guestEmail, specialRequest = '' } = payload || {};
  const floorNum = Number(floor);

  if (!Number.isInteger(floorNum) || floorNum < 1 || floorNum > TOTAL_FLOORS) {
    throw new HttpError(400, `Floor must be an integer between 1 and ${TOTAL_FLOORS}.`);
  }

  const stayDates = expandDateRange(checkIn, checkOut);
  if (stayDates.length === 0) {
    throw new HttpError(400, 'Please select valid dates for a stay of 1 to 60 nights.');
  }

  if (!guestName || !guestEmail) {
    throw new HttpError(400, 'Guest name and email are required.');
  }

  const store = readStore();
  for (const existing of store.roomBookings) {
    if (existing.floor !== floorNum) continue;
    const occupied = new Set(expandDateRange(existing.checkIn, existing.checkOut));
    if (stayDates.some((d) => occupied.has(d))) {
      throw new HttpError(409, `Suite on Floor ${floorNum} is already reserved for part of those dates.`);
    }
  }

  const floorMeta = findFloorByNumber(floorNum);
  const nights = stayDates.length;
  const subtotal = floorMeta.price * nights;
  const taxes = Math.round(subtotal * TAX_RATE);

  const booking = {
    code: generateConfirmationCode('AUR'),
    floor: floorNum,
    tier: floorMeta.tier,
    checkIn,
    checkOut,
    nights,
    guests: Number(guests) || 2,
    nightlyRate: floorMeta.price,
    subtotal,
    taxes,
    total: subtotal + taxes,
    guestName: String(guestName).trim(),
    guestEmail: String(guestEmail).trim(),
    specialRequest: String(specialRequest).trim(),
    createdAt: new Date().toISOString(),
  };

  store.roomBookings.push(booking);
  writeStore(store);
  return booking;
}

function createRestaurantReservation(payload) {
  const { date, time, zone = 'main', partySize = 2, guestName, guestEmail, occasion = '' } = payload || {};

  if (!date || !time || !guestName || !guestEmail) {
    throw new HttpError(400, 'Date, time, name, and email are required.');
  }

  const zoneMeta = findDiningZone(zone);
  const size = Math.max(1, Number(partySize) || 2);
  const store = readStore();

  const reservation = {
    code: generateConfirmationCode('NOIR'),
    date,
    time,
    zone: zoneMeta.id,
    zoneName: zoneMeta.name,
    partySize: size,
    tastingTotal: (TASTING_MENU_PRICE + zoneMeta.surcharge) * size,
    guestName: String(guestName).trim(),
    guestEmail: String(guestEmail).trim(),
    occasion: String(occasion).trim(),
    createdAt: new Date().toISOString(),
  };

  store.restaurantReservations.push(reservation);
  writeStore(store);
  return reservation;
}

function listAllReservations() {
  return readStore();
}

module.exports = {
  HttpError,
  createRoomBooking,
  createRestaurantReservation,
  listAllReservations,
};

