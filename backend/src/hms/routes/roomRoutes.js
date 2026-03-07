const express = require('express');
const router = express.Router();
const { getRooms, getRoom, createRoom, createRoomsBulk, updateRoom, updateRoomStatus, deleteRoom } = require('../controllers/roomController');
const { hmsAuth } = require('../../middleware/hmsAuth');

const { check } = require('express-validator');
const validate = require('../../middleware/validate');

router.use(hmsAuth);

router.get('/', getRooms);
router.post('/bulk', [
  check('roomNumbers', 'Room numbers are required').not().isEmpty(),
  check('type', 'Room type is required').isIn(['single','double','twin','suite','deluxe','penthouse']),
  check('pricePerNight', 'Price must be a positive number').isFloat({ min: 0 }),
  validate
], createRoomsBulk);

router.post('/', [
  check('roomNumber', 'Room number is required').not().isEmpty(),
  check('type', 'Room type is required').isIn(['single','double','twin','suite','deluxe','penthouse']),
  check('pricePerNight', 'Price must be a positive number').isFloat({ min: 0 }),
  validate
], createRoom);

router.get('/:id', getRoom);
router.put('/:id', [
  check('roomNumber', 'Room number cannot be empty').optional().not().isEmpty(),
  check('pricePerNight', 'Price must be a positive number').optional().isFloat({ min: 0 }),
  validate
], updateRoom);

router.patch('/:id/status', [
  check('status', 'Invalid status').isIn(['available', 'occupied', 'cleaning', 'maintenance']),
  validate
], updateRoomStatus);
router.delete('/:id', deleteRoom);

module.exports = router;
