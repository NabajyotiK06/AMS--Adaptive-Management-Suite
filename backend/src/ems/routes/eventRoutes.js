const express = require('express');
const router = express.Router();
const { getEvents, getEvent, createEvent, updateEvent, deleteEvent, getTickets, createTicket, updateTicket, deleteTicket } = require('../controllers/eventController');
const { emsAuth } = require('../../middleware/emsAuth');

const { check } = require('express-validator');
const validate = require('../../middleware/validate');

router.use(emsAuth);

router.get('/', getEvents);
router.post('/', [
  check('title', 'Title is required').not().isEmpty(),
  check('date', 'Valid date is required').isISO8601(),
  check('location', 'Location is required').not().isEmpty(),
  check('capacity', 'Capacity must be a positive number').isInt({ min: 1 }),
  validate
], createEvent);

router.get('/:id', getEvent);
router.put('/:id', [
  check('title', 'Title cannot be empty').optional().not().isEmpty(),
  check('date', 'Invalid date format').optional().isISO8601(),
  check('capacity', 'Capacity must be a positive number').optional().isInt({ min: 1 }),
  validate
], updateEvent);
router.delete('/:id', deleteEvent);

// Ticket sub-routes
router.get('/:id/tickets', getTickets);
router.post('/:id/tickets', createTicket);
router.put('/:eventId/tickets/:ticketId', updateTicket);
router.delete('/:eventId/tickets/:ticketId', deleteTicket);

module.exports = router;
