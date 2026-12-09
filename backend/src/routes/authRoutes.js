const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { verifyCaptchaMiddleware } = require('../middleware/captcha');
const { authLimiter } = require('../middleware/rateLimiter');

router.get('/captcha', authController.getCaptchaChallenge);

// Student login (CAPTCHA removed per user request)
router.post('/login/student', authLimiter, authController.loginStudent);

// Role-specific login endpoints (also optionally accept CAPTCHA; let's support clean role-specific login)
router.post('/login/college', authLimiter, authController.loginRole('COLLEGE_ADMIN'));
router.post('/login/university', authLimiter, authController.loginRole('UNIVERSITY_ADMIN'));
router.post('/login/company', authLimiter, authController.loginRole('COMPANY'));
router.post('/login/super-admin', authLimiter, authController.loginRole('SUPER_ADMIN'));

router.post('/register/company', authLimiter, authController.registerCompany);
router.post('/register/institution', authLimiter, authController.registerInstitutionRequest);

router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);

router.post('/change-password', authenticate, authController.changePassword);
router.get('/me', authenticate, authController.getMe);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
