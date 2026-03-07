const express = require('express');
const router = express.Router();
const { getStats } = require('../controllers/dashboardController');
const { hmsAuth } = require('../../middleware/hmsAuth');

router.get('/stats', hmsAuth, getStats);

module.exports = router;
