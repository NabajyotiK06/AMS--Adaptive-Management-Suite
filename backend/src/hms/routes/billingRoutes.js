const express = require('express');
const router = express.Router();
const { getBillings, getBilling, createBilling, updateBilling } = require('../controllers/billingController');
const { hmsAuth } = require('../../middleware/hmsAuth');

router.use(hmsAuth);

router.get('/', getBillings);
router.post('/', createBilling);
router.get('/:id', getBilling);
router.put('/:id', updateBilling);

module.exports = router;
