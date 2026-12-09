const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/universityController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');

router.use(authenticate, authorizeRoles('UNIVERSITY_ADMIN'));

router.get('/dashboard', ctrl.getUniversityDashboard);
router.get('/records', ctrl.listAffiliatedRecords);
router.patch('/certificates/:certificateId/verify', ctrl.verifySubmission);
router.patch('/colleges/:institutionId/status', ctrl.updateAffiliatedCollegeStatus);
router.get('/audit-reports', ctrl.getUniversityCorrectionsAndAudit);

module.exports = router;
