const Application = require('../models/Application');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const Interview = require('../models/Interview');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { matchResumeToJob } = require('../services/aiService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../utils/activityLogger');

const applyToJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { resumeId, coverLetter } = req.body;

  const job = await Job.findById(jobId).populate('company', 'name');
  if (!job || job.status !== 'active') {
    throw new AppError('This job is no longer accepting applications.', 400);
  }

  const existing = await Application.findOne({ job: jobId, applicant: req.user._id });
  if (existing && existing.status !== 'Withdrawn') {
    throw new AppError('You have already applied to this position.', 409);
  }

  const profile = await JobSeekerProfile.findOne({ user: req.user._id });
  let resume = null;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  } else if (profile?.primaryResume) {
    resume = await Resume.findById(profile.primaryResume);
  }

  const candidateSkills = Array.from(
    new Set([...(profile?.skills || []), ...(resume?.extractedSkills || [])])
  );
  const matchResult = await matchResumeToJob({
    resumeText: resume?.parsedText || profile?.bio || '',
    candidateSkills,
    candidateYears: profile?.experienceYears || 0,
    job,
  });

  let application;
  if (existing && existing.status === 'Withdrawn') {
    existing.status = 'Applied';
    existing.coverLetter = coverLetter || '';
    existing.resume = resume?._id || null;
    existing.resumeUrl = resume?.fileUrl || '';
    existing.aiMatchScore = matchResult.matchScore;
    existing.aiMatchExplanation = matchResult.explanation;
    existing.matchedSkills = matchResult.matchedSkills;
    existing.missingSkills = matchResult.missingSkills;
    existing.statusHistory.push({
      status: 'Applied',
      changedBy: req.user._id,
      note: 'Re-applied by candidate',
    });
    application = await existing.save();
  } else {
    application = await Application.create({
      job: job._id,
      applicant: req.user._id,
      recruiter: job.recruiter,
      company: job.company._id,
      resume: resume?._id || null,
      resumeUrl: resume?.fileUrl || '',
      coverLetter: coverLetter || '',
      aiMatchScore: matchResult.matchScore,
      aiMatchExplanation: matchResult.explanation,
      matchedSkills: matchResult.matchedSkills,
      missingSkills: matchResult.missingSkills,
      statusHistory: [
        {
          status: 'Applied',
          changedBy: req.user._id,
          note: 'Application submitted',
        },
      ],
    });
    await Job.findByIdAndUpdate(job._id, { $inc: { applicationsCount: 1 } });
  }

  const recruiter = await User.findById(job.recruiter).select('email name');
  await createNotification({
    recipientId: job.recruiter,
    senderId: req.user._id,
    type: 'application_submitted',
    title: `New application for ${job.title}`,
    message: `${req.user.name} applied to ${job.title} (AI Compatibility: ${matchResult.matchScore}%).`,
    link: `/recruiter/applicants?jobId=${job._id}`,
    emailTo: recruiter?.email,
  });

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'APPLICATION_SUBMITTED',
    entityType: 'Application',
    entityId: application._id,
    description: `${req.user.name} applied for ${job.title}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully!',
    data: { application },
  });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 10);
  const filter = { applicant: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('job', 'title location workMode employmentType salaryMin salaryMax salaryCurrency status')
      .populate('company', 'name logo location')
      .populate('resume', 'title fileUrl type')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      applications,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    applicant: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found.', 404);
  }
  if (['Selected', 'Rejected', 'Withdrawn'].includes(application.status)) {
    throw new AppError(`Cannot withdraw an application that is already ${application.status}.`, 400);
  }

  application.status = 'Withdrawn';
  application.statusHistory.push({
    status: 'Withdrawn',
    changedBy: req.user._id,
    note: 'Withdrawn by candidate',
  });
  await application.save();

  res.json({
    success: true,
    message: 'Application withdrawn.',
    data: { application },
  });
});

const getRecruiterApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = { recruiter: req.user._id, status: { $ne: 'Withdrawn' } };

  if (req.query.jobId && req.query.jobId !== 'all') {
    filter.job = req.query.jobId;
  }
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  let sortObj = { createdAt: -1 };
  if (req.query.sort === 'match_desc') {
    sortObj = { aiMatchScore: -1, createdAt: -1 };
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('applicant', 'name email avatar phone')
      .populate('job', 'title location workMode employmentType skillsRequired')
      .populate('resume', 'title fileUrl fileName type extractedSkills structuredData')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      applications,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, recruiterNotes } = req.body;
  const application = await Application.findById(req.params.id)
    .populate('job', 'title')
    .populate('applicant', 'name email');

  if (!application) throw new AppError('Application not found.', 404);
  if (String(application.recruiter) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Not authorized to update this application.', 403);
  }

  application.status = status;
  if (recruiterNotes !== undefined) {
    application.recruiterNotes = recruiterNotes;
  }
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: note || `Status updated to ${status}`,
  });

  await application.save();

  await createNotification({
    recipientId: application.applicant._id,
    senderId: req.user._id,
    type: 'application_status',
    title: `Application ${status}: ${application.job.title}`,
    message: `Your application status for "${application.job.title}" is now ${status}.${note ? ` Note: ${note}` : ''}`,
    link: '/jobseeker/applications',
    emailTo: application.applicant.email,
  });

  res.json({
    success: true,
    message: `Application updated to ${status}.`,
    data: { application },
  });
});

const scheduleInterview = asyncHandler(async (req, res) => {
  const { applicationId, scheduledAt, durationMinutes, mode, meetingLinkOrLocation, round, notes } =
    req.body;

  const application = await Application.findById(applicationId)
    .populate('job', 'title')
    .populate('applicant', 'name email');

  if (!application) throw new AppError('Application not found.', 404);
  if (String(application.recruiter) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Not authorized to schedule an interview for this application.', 403);
  }

  const interview = await Interview.create({
    application: application._id,
    job: application.job._id,
    candidate: application.applicant._id,
    recruiter: req.user._id,
    scheduledAt,
    durationMinutes: durationMinutes || 45,
    mode: mode || 'video',
    meetingLinkOrLocation,
    round: round || 'Technical Round 1',
    notes: notes || '',
  });

  application.status = 'Interview Scheduled';
  application.statusHistory.push({
    status: 'Interview Scheduled',
    changedBy: req.user._id,
    note: `${round || 'Interview'} scheduled for ${new Date(scheduledAt).toLocaleString()}`,
  });
  await application.save();

  await createNotification({
    recipientId: application.applicant._id,
    senderId: req.user._id,
    type: 'interview_scheduled',
    title: `Interview Scheduled: ${application.job.title}`,
    message: `Your ${round || 'interview'} (${mode || 'video'}) is scheduled for ${new Date(scheduledAt).toLocaleString()}. Details: ${meetingLinkOrLocation}`,
    link: '/jobseeker/applications',
    emailTo: application.applicant.email,
  });

  res.status(201).json({
    success: true,
    message: 'Interview scheduled and candidate notified.',
    data: { interview, application },
  });
});

const getMyInterviews = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'recruiter'
      ? { recruiter: req.user._id }
      : { candidate: req.user._id };

  const interviews = await Interview.find(filter)
    .populate('job', 'title location')
    .populate('candidate', 'name email avatar')
    .populate('recruiter', 'name email')
    .sort({ scheduledAt: 1 });

  res.json({ success: true, data: { interviews } });
});

module.exports = {
  applyToJob,
  getMyApplications,
  withdrawApplication,
  getRecruiterApplications,
  updateApplicationStatus,
  scheduleInterview,
  getMyInterviews,
};
