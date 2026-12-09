const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/collegeController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { uploadMiddleware } = require('../middleware/upload');

router.use(authenticate, authorizeRoles('COLLEGE_ADMIN'));

router.get('/dashboard', ctrl.getCollegeDashboard);
router.get('/students', ctrl.listCollegeStudents);
router.post('/students', ctrl.registerStudent);
router.patch('/students/:studentId', ctrl.updateStudent);

router.get('/certificates', ctrl.listCollegeCertificates);
router.post('/certificates', uploadMiddleware.single('certificateFile'), ctrl.uploadCertificate);
router.put(
  '/certificates/:certificateId/replace',
  uploadMiddleware.single('certificateFile'),
  ctrl.replaceCertificate
);
router.patch('/certificates/:certificateId/revoke', ctrl.revokeCertificate);
router.get('/certificates/:certificateId/file', ctrl.streamCollegeCertificateFile);

// Explicitly prohibit deletion of official certificates
router.delete('/certificates/:certificateId', (_req, res) => {
  res.status(405).json({
    message: 'Deletion of official certificates is prohibited. Use revoke or replace instead.',
  });
});

router.get('/audit-history', ctrl.getCollegeAuditHistory);

module.exports = router;
