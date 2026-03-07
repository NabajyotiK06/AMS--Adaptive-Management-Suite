const express = require('express');
const router = express.Router();
const { getGuests, getGuest, getGuestDetails, createGuest, updateGuest, deleteGuest } = require('../controllers/guestController');
const { hmsAuth } = require('../../middleware/hmsAuth');

router.use(hmsAuth);

router.get('/', getGuests);
router.get('/:id/details', getGuestDetails);
// router.post('/', createGuest); // Disabled: Guests are created via reservations
router.get('/:id', getGuest);
// router.put('/:id', updateGuest); // Disabled: Guests are updated via reservations
// router.delete('/:id', deleteGuest); // Disabled: Guests are read-only in directory

module.exports = router;
