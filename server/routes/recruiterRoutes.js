const express = require('express');
const router = express.Router();
const recruiterController = require('../controllers/recruiterController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.use(protect, authorize('recruiter', 'admin'));

router.get('/context', recruiterController.getRecruiterContext);
router.put('/profile', recruiterController.updateRecruiterProfile);
router.put('/company', recruiterController.upsertCompany);
router.post('/company/logo', uploadImage.single('logo'), recruiterController.uploadCompanyLogo);
router.get('/jobs', recruiterController.getRecruiterJobs);
router.get('/analytics', recruiterController.getRecruiterAnalytics);
router.get('/candidates/:candidateId', recruiterController.getCandidateProfile);

module.exports = router;
