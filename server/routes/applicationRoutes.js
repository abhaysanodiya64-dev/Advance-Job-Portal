const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { applyJobSchema, updateApplicationStatusSchema } = require('../validators/jobValidator');

router.use(protect);

// Job seeker endpoints
router.post('/apply/:jobId', authorize('jobseeker'), validate(applyJobSchema), applicationController.applyToJob);
router.get('/my', authorize('jobseeker'), applicationController.getMyApplications);
router.patch('/:id/withdraw', authorize('jobseeker'), applicationController.withdrawApplication);

// Shared interviews
router.get('/interviews', authorize('jobseeker', 'recruiter'), applicationController.getMyInterviews);

// Recruiter endpoints
router.get('/recruiter', authorize('recruiter', 'admin'), applicationController.getRecruiterApplications);
router.patch(
  '/:id/status',
  authorize('recruiter', 'admin'),
  validate(updateApplicationStatusSchema),
  applicationController.updateApplicationStatus
);
router.post('/interviews', authorize('recruiter', 'admin'), applicationController.scheduleInterview);

module.exports = router;
