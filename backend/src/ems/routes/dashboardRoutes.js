const express = require('express');
const router = express.Router();
const { getStats } = require('../controllers/dashboardController');
const { emsAuth } = require('../../middleware/emsAuth');

router.get('/stats', emsAuth, getStats);

module.exports = router;
