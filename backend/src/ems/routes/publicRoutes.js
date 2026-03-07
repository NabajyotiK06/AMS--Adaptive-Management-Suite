const express = require('express');
const router = express.Router();
const { getPublicTicket, publicRegister } = require('../controllers/publicController');
const { check } = require('express-validator');
const validate = require('../../middleware/validate');

router.get('/tickets/:id', getPublicTicket);
router.post('/register', [
  check('ticketId', 'Ticket ID is required').not().isEmpty(),
  check('name', 'Name is required').not().isEmpty(),
  check('email', 'Valid email is required').isEmail(),
  validate
], publicRegister);

module.exports = router;
