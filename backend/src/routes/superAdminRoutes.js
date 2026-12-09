const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/superAdminController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');

router.use(authenticate, authorizeRoles('SUPER_ADMIN'));

router.get('/overview', ctrl.getSystemOverview);
router.get('/institutions', ctrl.listInstitutions);
router.post('/institutions', ctrl.createInstitution);
router.patch('/institutions/:institutionId', ctrl.updateInstitutionStatus);

router.get('/admins', ctrl.listAdminAccounts);
router.post('/admins', ctrl.createInstitutionAdmin);
router.patch('/admins/:userId/status', ctrl.updateAdminStatus);

router.get('/students', ctrl.listAllStudents);
router.get('/certificates', ctrl.listAllCertificates);
router.get('/verification-logs', ctrl.getVerificationLogs);
router.get('/audit-logs', ctrl.getAuditLogs);

module.exports = router;
