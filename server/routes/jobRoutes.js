const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { jobBodySchema } = require('../validators/jobValidator');

router.get('/', optionalAuth, jobController.getJobs);
router.get('/featured', jobController.getFeaturedJobs);
router.get('/categories', jobController.getJobCategories);
router.get('/companies', jobController.getPublicCompanies);
router.get('/companies/:id', jobController.getCompanyById);
router.post('/companies/:id/reviews', protect, authorize('jobseeker'), jobController.addCompanyReview);
router.post('/report', protect, jobController.reportEntity);

router.get('/:id', optionalAuth, jobController.getJobById);
router.post('/', protect, authorize('recruiter', 'admin'), validate(jobBodySchema), jobController.createJob);
router.put('/:id', protect, authorize('recruiter', 'admin'), validate(jobBodySchema), jobController.updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), jobController.deleteJob);

module.exports = router;
