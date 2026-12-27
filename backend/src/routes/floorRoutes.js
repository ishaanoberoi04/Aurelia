const express = require('express');
const { getFloors, getAvailability } = require('../controllers/floorController');

const router = express.Router();

router.get('/floors', getFloors);
router.get('/availability', getAvailability);

module.exports = router;
