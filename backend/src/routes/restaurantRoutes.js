const express = require('express');
const { getSlots, postReservation } = require('../controllers/restaurantController');

const router = express.Router();

router.get('/restaurant/slots', getSlots);
router.post('/restaurant/reservations', postReservation);

module.exports = router;
