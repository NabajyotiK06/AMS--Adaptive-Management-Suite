const express = require('express');
const router = express.Router();
const { getParticipants, addParticipant, removeParticipant, checkIn } = require('../controllers/participantController');
const { emsAuth } = require('../../middleware/emsAuth');

router.use(emsAuth);

router.get('/', getParticipants);
router.post('/', addParticipant);
router.delete('/:id', removeParticipant);
router.patch('/:id/checkin', checkIn);

module.exports = router;
