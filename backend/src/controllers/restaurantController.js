const { DINING_ZONES } = require('../data/catalog');
const { getRestaurantSlots } = require('../services/availabilityService');
const { createRestaurantReservation } = require('../services/bookingService');

function getSlots(req, res, next) {
  try {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const zoneId = String(req.query.zone || 'main');
    const result = getRestaurantSlots(date, zoneId);
    res.json({ ...result, zones: DINING_ZONES });
  } catch (err) {
    next(err);
  }
}

function postReservation(req, res, next) {
  try {
    const reservation = createRestaurantReservation(req.body);
    res.status(201).json({ reservation });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSlots, postReservation };
