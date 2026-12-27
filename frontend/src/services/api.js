import { FLOORS, DINING_ZONES, TIME_SLOTS, getLocalBookedDates } from '../data/floors.js';

const API_BASE = '/api';

async function safeFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchFloorsCatalog() {
  try {
    return await safeFetch(`${API_BASE}/floors`);
  } catch {
    return { floors: FLOORS, diningZones: DINING_ZONES };
  }
}

export async function fetchFloorAvailability(floor, monthKey) {
  try {
    return await safeFetch(`${API_BASE}/availability?floor=${floor}&month=${monthKey}`);
  } catch {
    const [yearStr, monthStr] = monthKey.split('-');
    return {
      floor,
      month: monthKey,
      bookedDates: getLocalBookedDates(floor, Number(yearStr), Number(monthStr)),
      offlineFallback: true,
    };
  }
}

export async function submitRoomBooking(payload) {
  return safeFetch('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
export async function fetchRestaurantSlots(date, zoneId) {
  try {
    return await safeFetch(`${API_BASE}/restaurant/slots?date=${date}&zone=${zoneId}`);
  } catch {
    const zone = DINING_ZONES.find((z) => z.id === zoneId) || DINING_ZONES[0];
    const slots = TIME_SLOTS.map((time, idx) => {
      const seedChar = date.charCodeAt(8) || 1;
      const hash = Math.sin(seedChar * 17 + idx * 31 + zone.id.charCodeAt(0) * 13) * 1000;
      const taken = Math.floor((hash - Math.floor(hash)) * Math.min(zone.capacity, 3));
      const remaining = Math.max(0, zone.capacity - taken);
      return { time, remaining, available: remaining > 0 };
    });
    return { date, zone, zones: DINING_ZONES, slots, offlineFallback: true };
  }
}

export async function submitRestaurantReservation(payload) {
  try {
    return await safeFetch(`${API_BASE}/restaurant/reservations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.message && !err.message.toLowerCase().includes('failed to fetch')) {
      throw err;
    }
    const zone = DINING_ZONES.find((z) => z.id === payload.zone) || DINING_ZONES[0];
    return {
      reservation: {
        code: `NOIR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        date: payload.date,
        time: payload.time,
        zone: zone.id,
        zoneName: zone.name,
        partySize: payload.partySize,
        tastingTotal: (240 + zone.surcharge) * payload.partySize,
        guestName: payload.guestName,
        guestEmail: payload.guestEmail,
      },
      offlineMode: true,
    };
  }
}

