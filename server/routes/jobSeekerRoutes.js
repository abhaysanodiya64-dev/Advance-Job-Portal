const express = require('express');
const router = express.Router();
const jobSeekerController = require('../controllers/jobSeekerController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage, uploadResume } = require('../middleware/upload');

router.use(protect, authorize('jobseeker'));

router.get('/dashboard', jobSeekerController.getDashboardStats);
router.get('/profile', jobSeekerController.getProfile);
router.put('/profile', jobSeekerController.updateProfile);
router.post('/avatar', uploadImage.single('avatar'), jobSeekerController.uploadAvatar);

router.get('/resumes', jobSeekerController.getResumes);
router.post('/resumes/upload', uploadResume.single('resume'), jobSeekerController.uploadResumePdf);
router.post('/resumes/builder', jobSeekerController.saveBuilderResume);
router.patch('/resumes/:id/primary', jobSeekerController.setPrimaryResume);
router.delete('/resumes/:id', jobSeekerController.deleteResume);

router.get('/saved-jobs', jobSeekerController.getSavedJobs);
router.post('/saved-jobs/:jobId', jobSeekerController.toggleSavedJob);

module.exports = router;
