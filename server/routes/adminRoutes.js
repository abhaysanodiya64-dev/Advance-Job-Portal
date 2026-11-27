const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/analytics', adminController.getAdminAnalytics);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.toggleUserStatus);
router.get('/companies', adminController.getCompaniesAdmin);
router.patch('/companies/:id/verify', adminController.verifyCompany);
router.get('/jobs', adminController.getAllJobsAdmin);
router.patch('/jobs/:id/moderate', adminController.moderateJob);
router.get('/applications', adminController.getAllApplicationsAdmin);
router.get('/reports', adminController.getReports);
router.patch('/reports/:id', adminController.updateReport);
router.get('/activity-logs', adminController.getActivityLogs);

module.exports = router;
