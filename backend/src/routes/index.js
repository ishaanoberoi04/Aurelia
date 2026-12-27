const express = require('express');
const { HOTEL_NAME, TOTAL_FLOORS } = require('../config/env');
const floorRoutes = require('./floorRoutes');
const bookingRoutes = require('./bookingRoutes');
const restaurantRoutes = require('./restaurantRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    hotel: HOTEL_NAME,
    floors: TOTAL_FLOORS,
    timestamp: new Date().toISOString(),
  });
});

router.use(floorRoutes);
router.use(bookingRoutes);
router.use(restaurantRoutes);

module.exports = router;
