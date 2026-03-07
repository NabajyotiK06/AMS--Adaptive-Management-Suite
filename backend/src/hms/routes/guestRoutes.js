const express = require('express');
const router = express.Router();
const { getGuests, getGuest, createGuest, updateGuest, deleteGuest } = require('../controllers/guestController');
const { hmsAuth } = require('../../middleware/hmsAuth');

router.use(hmsAuth);

router.get('/', getGuests);
router.post('/', createGuest);
router.get('/:id', getGuest);
router.put('/:id', updateGuest);
router.delete('/:id', deleteGuest);

module.exports = router;
