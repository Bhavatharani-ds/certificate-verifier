const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles, requirePasswordChanged } = require('../middleware/rbac');

router.use(authenticate, authorizeRoles('STUDENT'), requirePasswordChanged);

router.get('/dashboard', ctrl.getStudentDashboard);
router.get('/certificates/:certificateId/file', ctrl.streamOwnCertificateFile);
router.get('/certificates/:certificateId/summary', ctrl.downloadVerifiedCertificateSummary);
router.patch('/consent/:consentId', ctrl.respondToConsentRequest);

// Strictly deny student upload/edit/delete attempts
router.post('/certificates', (_req, res) => {
  res.status(403).json({ message: 'Students are not permitted to upload official certificates.' });
});
router.delete('/certificates/:certificateId', (_req, res) => {
  res.status(403).json({ message: 'Students cannot delete official certificates.' });
});

module.exports = router;
