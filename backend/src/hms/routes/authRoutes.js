const express = require('express');
const router = express.Router();
const { register, login, logout, getMe, updateProfile, addTeamMember, getTeam, removeTeamMember } = require('../controllers/authController');
const { hmsAuth } = require('../../middleware/hmsAuth');
const upload = require('../../middleware/uploadMiddleware');

const { check } = require('express-validator');
const validate = require('../../middleware/validate');

router.post('/register', upload.single('logo'), [
  check('name', 'Name is required').not().isEmpty(),
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
  check('hotelName', 'Hotel name is required').not().isEmpty(),
  validate
], register);

router.post('/login', [
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Password is required').exists(),
  validate
], login);

router.post('/logout', hmsAuth, logout);
router.get('/me', hmsAuth, getMe);
router.put('/profile', [
  hmsAuth,
  upload.single('logo'),
  check('name', 'Name is required').optional().not().isEmpty(),
  check('hotelName', 'Hotel name is required').optional().not().isEmpty(),
  validate
], updateProfile);

const { hmsRequireRole } = require('../../middleware/hmsAuth');

// Team Routes
router.post('/team', hmsAuth, hmsRequireRole('owner'), addTeamMember);
router.get('/team', hmsAuth, hmsRequireRole('owner'), getTeam);
router.delete('/team/:id', hmsAuth, hmsRequireRole('owner'), removeTeamMember);

// Delete entire hotel
const { deleteHotel } = require('../controllers/authController');
router.delete('/hotel', hmsAuth, hmsRequireRole('owner'), deleteHotel);

module.exports = router;
