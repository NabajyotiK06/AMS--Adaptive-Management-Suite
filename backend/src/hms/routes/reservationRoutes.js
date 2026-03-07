const express = require('express');
const router = express.Router();
const { getReservations, getReservation, createReservation, updateReservation, updateReservationStatus, checkIn, checkOut, deleteReservation } = require('../controllers/reservationController');
const { hmsAuth } = require('../../middleware/hmsAuth');

router.use(hmsAuth);

router.get('/', getReservations);
router.post('/', createReservation);
router.get('/:id', getReservation);
router.put('/:id', updateReservation);
router.patch('/:id/status', updateReservationStatus);
router.patch('/:id/checkin', checkIn);
router.patch('/:id/checkout', checkOut);
router.delete('/:id', deleteReservation);

module.exports = router;
