const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/companyController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { uploadMiddleware } = require('../middleware/upload');
const { verifyLimiter } = require('../middleware/rateLimiter');

router.use(authenticate, authorizeRoles('COMPANY'));

router.get('/search', verifyLimiter, ctrl.searchRecords);
router.post(
  '/verify',
  verifyLimiter,
  uploadMiddleware.single('certificateFile'),
  ctrl.verifyCertificate
);
router.post('/consent-request', ctrl.requestStudentConsent);
router.get('/history', ctrl.getCompanyVerificationHistory);

module.exports = router;
