const express = require('express');
const router = express.Router();
const { register, login, logout, getMe, updateProfile } = require('../controllers/authController');
const { emsAuth } = require('../../middleware/emsAuth');
const upload = require('../../middleware/uploadMiddleware');

const { check } = require('express-validator');
const validate = require('../../middleware/validate');

router.post('/register', upload.single('logo'), [
  check('name', 'Name is required').not().isEmpty(),
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
  check('organizationName', 'Organization name is required').not().isEmpty(),
  validate
], register);

router.post('/login', [
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Password is required').exists(),
  validate
], login);

router.post('/logout', emsAuth, logout);
router.get('/me', emsAuth, getMe);
router.put('/profile', [
  emsAuth,
  upload.single('logo'),
  check('name', 'Name is required').optional().not().isEmpty(),
  check('organizationName', 'Organization name is required').optional().not().isEmpty(),
  validate
], updateProfile);

module.exports = router;
