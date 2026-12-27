const express = require('express');
const { postBooking, getReservations } = require('../controllers/bookingController');

const router = express.Router();

router.post('/bookings', postBooking);
router.get('/reservations', getReservations);

module.exports = router;
