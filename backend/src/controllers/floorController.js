const { FLOORS, DINING_ZONES } = require('../data/catalog');
const { TOTAL_FLOORS } = require('../config/env');
const { getFloorAvailability } = require('../services/availabilityService');
const { HttpError } = require('../services/bookingService');

function getFloors(req, res) {
  res.json({ floors: FLOORS, diningZones: DINING_ZONES });
}

function getAvailability(req, res, next) {
  try {
    const floorNum = Number(req.query.floor);
    if (!Number.isInteger(floorNum) || floorNum < 1 || floorNum > TOTAL_FLOORS) {
      throw new HttpError(400, `Floor must be an integer between 1 and ${TOTAL_FLOORS}.`);
    }
    const result = getFloorAvailability(floorNum, req.query.month);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { getFloors, getAvailability };
