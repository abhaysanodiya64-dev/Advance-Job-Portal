const pdfParse = require('pdf-parse');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const Resume = require('../models/Resume');
const SavedJob = require('../models/SavedJob');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadFile, deleteFile } = require('../services/storageService');
const { extractSkillsFromText } = require('../services/aiService');

const getProfile = asyncHandler(async (req, res) => {
  let profile = await JobSeekerProfile.findOne({ user: req.user._id })
    .populate('primaryResume')
    .populate('user', 'name email avatar phone isEmailVerified');

  if (!profile) {
    profile = await JobSeekerProfile.create({ user: req.user._id });
    profile = await JobSeekerProfile.findById(profile._id)
      .populate('primaryResume')
      .populate('user', 'name email avatar phone isEmailVerified');
  }

  const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { profile, resumes },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    headline,
    bio,
    location,
    skills,
    experienceYears,
    expectedSalary,
    preferredWorkMode,
    preferredJobTypes,
    education,
    experience,
    portfolioUrl,
    githubUrl,
    linkedinUrl,
    openToWork,
  } = req.body;

  if (name || phone !== undefined) {
    const updates = {};
    if (name) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    await User.findByIdAndUpdate(req.user._id, updates);
  }

  let profile = await JobSeekerProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new JobSeekerProfile({ user: req.user._id });
  }

  if (headline !== undefined) profile.headline = headline;
  if (bio !== undefined) profile.bio = bio;
  if (location !== undefined) profile.location = location;
  if (Array.isArray(skills)) profile.skills = skills;
  if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears);
  if (expectedSalary !== undefined) profile.expectedSalary = expectedSalary;
  if (preferredWorkMode !== undefined) profile.preferredWorkMode = preferredWorkMode;
  if (Array.isArray(preferredJobTypes)) profile.preferredJobTypes = preferredJobTypes;
  if (Array.isArray(education)) profile.education = education;
  if (Array.isArray(experience)) profile.experience = experience;
  if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
  if (githubUrl !== undefined) profile.githubUrl = githubUrl;
  if (linkedinUrl !== undefined) profile.linkedinUrl = linkedinUrl;
  if (openToWork !== undefined) profile.openToWork = Boolean(openToWork);

  await profile.save();
  await profile.populate('user', 'name email avatar phone isEmailVerified');

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { profile },
  });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400);
  }

  const user = await User.findById(req.user._id);
  if (user.avatar?.publicId) {
    await deleteFile(user.avatar.publicId, 'image');
  }

  const uploaded = await uploadFile(req.file, 'avatars', 'image');
  user.avatar = uploaded;
  await user.save();

  res.json({
    success: true,
    message: 'Profile picture updated.',
    data: { avatar: uploaded },
  });
});

const uploadResumePdf = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach a PDF resume file.', 400);
  }

  let parsedText = '';
  try {
    const parsed = await pdfParse(req.file.buffer);
    parsedText = (parsed.text || '').trim();
  } catch (err) {
    console.warn('PDF text parse warning:', err.message);
  }

  const extractedSkills = extractSkillsFromText(parsedText);
  const uploaded = await uploadFile(req.file, 'resumes', 'raw');

  const existingCount = await Resume.countDocuments({ user: req.user._id });
  const isPrimary = existingCount === 0 || req.body.isPrimary === 'true';

  if (isPrimary) {
    await Resume.updateMany({ user: req.user._id }, { isPrimary: false });
  }

  const resume = await Resume.create({
    user: req.user._id,
    title: req.body.title || req.file.originalname.replace(/\.pdf$/i, ''),
    type: 'uploaded',
    fileUrl: uploaded.url,
    filePublicId: uploaded.publicId,
    fileName: req.file.originalname,
    fileSize: req.file.size,
    parsedText,
    extractedSkills,
    isPrimary,
  });

  const profile = await JobSeekerProfile.findOne({ user: req.user._id });
  if (profile) {
    if (isPrimary) profile.primaryResume = resume._id;
    if (extractedSkills.length > 0 && profile.skills.length === 0) {
      profile.skills = extractedSkills;
    }
    await profile.save();
  }

  res.status(201).json({
    success: true,
    message: 'Resume uploaded and parsed successfully.',
    data: { resume },
  });
});

const saveBuilderResume = asyncHandler(async (req, res) => {
  const { resumeId, title, structuredData, isPrimary } = req.body;

  const textParts = [
    structuredData?.fullName,
    structuredData?.summary,
    (structuredData?.skills || []).join(' '),
    ...(structuredData?.experience || []).map((e) => `${e.title} ${e.company} ${e.description}`),
    ...(structuredData?.education || []).map((e) => `${e.degree} ${e.institution}`),
    ...(structuredData?.projects || []).map((p) => `${p.name} ${p.description} ${p.tech}`),
  ].filter(Boolean);

  const parsedText = textParts.join('\n');
  const extractedSkills = Array.from(
    new Set([...(structuredData?.skills || []), ...extractSkillsFromText(parsedText)])
  );

  if (isPrimary) {
    await Resume.updateMany({ user: req.user._id }, { isPrimary: false });
  }

  let resume;
  if (resumeId) {
    resume = await Resume.findOneAndUpdate(
      { _id: resumeId, user: req.user._id },
      {
        title: title || 'Built Resume',
        type: 'builder',
        structuredData,
        parsedText,
        extractedSkills,
        ...(isPrimary !== undefined ? { isPrimary } : {}),
      },
      { new: true }
    );
    if (!resume) throw new AppError('Resume not found.', 404);
  } else {
    const count = await Resume.countDocuments({ user: req.user._id });
    const makePrimary = count === 0 || Boolean(isPrimary);
    resume = await Resume.create({
      user: req.user._id,
      title: title || `${structuredData?.fullName || 'My'} Resume`,
      type: 'builder',
      structuredData,
      parsedText,
      extractedSkills,
      isPrimary: makePrimary,
    });
  }

  if (resume.isPrimary) {
    await JobSeekerProfile.findOneAndUpdate(
      { user: req.user._id },
      { primaryResume: resume._id }
    );
  }

  res.status(201).json({
    success: true,
    message: 'Resume saved successfully.',
    data: { resume },
  });
});

const getResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({ isPrimary: -1, createdAt: -1 });
  res.json({ success: true, data: { resumes } });
});

const setPrimaryResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) throw new AppError('Resume not found.', 404);

  await Resume.updateMany({ user: req.user._id }, { isPrimary: false });
  resume.isPrimary = true;
  await resume.save();

  await JobSeekerProfile.findOneAndUpdate(
    { user: req.user._id },
    { primaryResume: resume._id }
  );

  res.json({ success: true, message: 'Primary resume updated.', data: { resume } });
});

const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) throw new AppError('Resume not found.', 404);

  if (resume.filePublicId) {
    await deleteFile(resume.filePublicId, 'raw');
  }
  await resume.deleteOne();

  const profile = await JobSeekerProfile.findOne({ user: req.user._id });
  if (profile && String(profile.primaryResume) === String(resume._id)) {
    const nextResume = await Resume.findOne({ user: req.user._id });
    profile.primaryResume = nextResume ? nextResume._id : null;
    if (nextResume) {
      nextResume.isPrimary = true;
      await nextResume.save();
    }
    await profile.save();
  }

  res.json({ success: true, message: 'Resume deleted.' });
});

const getSavedJobs = asyncHandler(async (req, res) => {
  const saved = await SavedJob.find({ user: req.user._id })
    .populate({
      path: 'job',
      populate: { path: 'company', select: 'name logo location industry verificationStatus' },
    })
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      savedJobs: saved.filter((s) => s.job && s.job.status !== 'removed'),
    },
  });
});

const toggleSavedJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const existing = await SavedJob.findOne({ user: req.user._id, job: jobId });
  if (existing) {
    await existing.deleteOne();
    return res.json({ success: true, saved: false, message: 'Removed from saved jobs.' });
  }
  await SavedJob.create({ user: req.user._id, job: jobId });
  res.json({ success: true, saved: true, message: 'Job bookmarked!' });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [profile, applications, savedCount, upcomingInterviews] = await Promise.all([
    JobSeekerProfile.findOne({ user: userId }),
    Application.find({ applicant: userId })
      .populate({
        path: 'job',
        select: 'title location workMode employmentType salaryMin salaryMax',
      })
      .populate('company', 'name logo')
      .sort({ createdAt: -1 }),
    SavedJob.countDocuments({ user: userId }),
    Interview.find({ candidate: userId, status: 'scheduled', scheduledAt: { $gte: new Date() } })
      .populate('job', 'title')
      .sort({ scheduledAt: 1 })
      .limit(5),
  ]);

  const statusBreakdown = applications.reduce((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const statusChart = Object.entries(statusBreakdown).map(([name, value]) => ({
    name,
    value,
  }));

  res.json({
    success: true,
    data: {
      stats: {
        totalApplications: applications.length,
        shortlistedCount:
          (statusBreakdown['Shortlisted'] || 0) + (statusBreakdown['Interview Scheduled'] || 0),
        interviewsCount: upcomingInterviews.length,
        savedJobsCount: savedCount,
        profileCompleteness: profile?.profileCompleteness || 20,
      },
      statusChart,
      recentApplications: applications.slice(0, 6),
      upcomingInterviews,
    },
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  uploadResumePdf,
  saveBuilderResume,
  getResumes,
  setPrimaryResume,
  deleteResume,
  getSavedJobs,
  toggleSavedJob,
  getDashboardStats,
};
