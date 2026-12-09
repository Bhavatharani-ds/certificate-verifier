const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/publicController');

router.get('/stats', ctrl.getPortalStats);
router.post('/support', ctrl.submitSupportTicket);

module.exports = router;
