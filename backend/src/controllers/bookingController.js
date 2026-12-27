const { createRoomBooking, listAllReservations } = require('../services/bookingService');

function postBooking(req, res, next) {
  try {
    const booking = createRoomBooking(req.body);
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

function getReservations(req, res, next) {
  try {
    res.json(listAllReservations());
  } catch (err) {
    next(err);
  }
}

module.exports = { postBooking, getReservations };
