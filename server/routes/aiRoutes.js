const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');

router.use(protect, aiLimiter);

router.post('/analyze-resume', authorize('jobseeker', 'recruiter', 'admin'), aiController.analyzeResumeEndpoint);
router.post('/match-job', authorize('jobseeker', 'recruiter', 'admin'), aiController.matchJobEndpoint);
router.post('/skill-gap', authorize('jobseeker'), aiController.skillGapEndpoint);
router.get('/recommendations', authorize('jobseeker'), aiController.recommendJobsEndpoint);
router.post('/generate-job-description', authorize('recruiter', 'admin'), aiController.generateJobDescriptionEndpoint);
router.post('/interview-questions', authorize('jobseeker', 'recruiter', 'admin'), aiController.interviewQuestionsEndpoint);
router.post('/rank-candidates/:jobId', authorize('recruiter', 'admin'), aiController.rankJobCandidatesEndpoint);

module.exports = router;
