const Resume = require('../models/Resume');
const Job = require('../models/Job');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const Application = require('../models/Application');
const Company = require('../models/Company');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');

const analyzeResumeEndpoint = asyncHandler(async (req, res) => {
  const { resumeId, resumeText, targetRole } = req.body;

  let textToAnalyze = resumeText || '';
  let skills = [];
  let resumeDoc = null;

  if (resumeId) {
    resumeDoc = await Resume.findOne({ _id: resumeId, user: req.user._id });
    if (!resumeDoc) throw new AppError('Resume not found.', 404);
    textToAnalyze = textToAnalyze || resumeDoc.parsedText || JSON.stringify(resumeDoc.structuredData || {});
    skills = resumeDoc.extractedSkills || [];
  } else {
    const profile = await JobSeekerProfile.findOne({ user: req.user._id }).populate('primaryResume');
    if (profile) {
      skills = profile.skills || [];
      if (!textToAnalyze && profile.primaryResume) {
        resumeDoc = profile.primaryResume;
        textToAnalyze = profile.primaryResume.parsedText || '';
      }
      if (!textToAnalyze) {
        textToAnalyze = `${profile.headline || ''}\n${profile.bio || ''}\nSkills: ${skills.join(', ')}`;
      }
    }
  }

  if (!textToAnalyze.trim() && skills.length === 0) {
    throw new AppError('Please upload a resume or paste resume content to analyze.', 400);
  }

  const analysis = await aiService.analyzeResume({
    resumeText: textToAnalyze,
    skills,
    targetRole,
  });

  if (resumeDoc) {
    resumeDoc.aiAnalysis = {
      overallScore: analysis.overallScore,
      strengths: analysis.strengths,
      weaknesses: analysis.weaknesses,
      suggestions: analysis.suggestions,
      analyzedAt: new Date(),
    };
    await resumeDoc.save();
  }

  res.json({ success: true, data: analysis });
});

const matchJobEndpoint = asyncHandler(async (req, res) => {
  const { jobId, resumeId, resumeText } = req.body;
  const job = await Job.findById(jobId).populate('company', 'name');
  if (!job) throw new AppError('Job not found.', 404);

  const profile = await JobSeekerProfile.findOne({ user: req.user._id }).populate('primaryResume');
  let resume = null;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  } else {
    resume = profile?.primaryResume || null;
  }

  const candidateSkills = Array.from(
    new Set([...(profile?.skills || []), ...(resume?.extractedSkills || [])])
  );
  const text = resumeText || resume?.parsedText || profile?.bio || '';

  const match = await aiService.matchResumeToJob({
    resumeText: text,
    candidateSkills,
    candidateYears: profile?.experienceYears || 0,
    job,
  });

  res.json({
    success: true,
    data: {
      jobTitle: job.title,
      companyName: job.company?.name,
      ...match,
    },
  });
});

const skillGapEndpoint = asyncHandler(async (req, res) => {
  const { jobId, targetRole } = req.body;
  const profile = await JobSeekerProfile.findOne({ user: req.user._id }).populate('primaryResume');
  const job = jobId ? await Job.findById(jobId) : null;

  const candidateSkills = Array.from(
    new Set([
      ...(profile?.skills || []),
      ...(profile?.primaryResume?.extractedSkills || []),
    ])
  );

  const result = await aiService.analyzeSkillGap({
    candidateSkills,
    resumeText: profile?.primaryResume?.parsedText || profile?.bio || '',
    targetRole: targetRole || profile?.headline || 'Full Stack Developer',
    job,
  });

  res.json({ success: true, data: result });
});

const recommendJobsEndpoint = asyncHandler(async (req, res) => {
  const profile = await JobSeekerProfile.findOne({ user: req.user._id }).populate('primaryResume');
  const activeJobs = await Job.find({ status: 'active' })
    .populate('company', 'name logo location industry verificationStatus')
    .sort({ createdAt: -1 })
    .limit(25);

  const result = await aiService.recommendJobs({
    profile: profile || { skills: [], experienceYears: 0 },
    resumeText: profile?.primaryResume?.parsedText || '',
    jobs: activeJobs,
  });

  res.json({
    success: true,
    data: {
      recommendations: result.recommendations.slice(0, 10),
      disclaimer: result.disclaimer,
    },
  });
});

const generateJobDescriptionEndpoint = asyncHandler(async (req, res) => {
  const { title, skills, experienceLevel, workMode, employmentType } = req.body;
  if (!title) throw new AppError('Job title is required to generate a description.', 400);

  const company = await Company.findOne({ owner: req.user._id });
  const generated = await aiService.generateJobDescription({
    title,
    companyName: company?.name || 'SmartHire Partner',
    industry: company?.industry || 'Technology',
    skills: Array.isArray(skills) ? skills : [],
    experienceLevel,
    workMode,
    employmentType,
  });

  res.json({ success: true, data: generated });
});

const interviewQuestionsEndpoint = asyncHandler(async (req, res) => {
  const { jobId, round, customSkills } = req.body;
  const job = jobId ? await Job.findById(jobId) : null;
  const profile = await JobSeekerProfile.findOne({ user: req.user._id });

  const result = await aiService.generateInterviewQuestions({
    job: job || { title: req.body.jobTitle || 'Software Engineer', skillsRequired: customSkills || [] },
    candidateSkills: customSkills || profile?.skills || [],
    round: round || 'Technical',
  });

  res.json({ success: true, data: result });
});

const rankJobCandidatesEndpoint = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const job = await Job.findById(jobId);
  if (!job) throw new AppError('Job not found.', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Not authorized to rank candidates for this job.', 403);
  }

  const applications = await Application.find({ job: jobId, status: { $ne: 'Withdrawn' } })
    .populate('applicant', 'name email avatar')
    .populate('resume', 'title parsedText extractedSkills fileUrl');

  const ranked = [];
  for (const app of applications) {
    const profile = await JobSeekerProfile.findOne({ user: app.applicant._id });
    const result = await aiService.matchResumeToJob({
      resumeText: app.resume?.parsedText || profile?.bio || '',
      candidateSkills: Array.from(
        new Set([...(profile?.skills || []), ...(app.resume?.extractedSkills || [])])
      ),
      candidateYears: profile?.experienceYears || 0,
      job,
    });

    app.aiMatchScore = result.matchScore;
    app.aiMatchExplanation = result.explanation;
    app.matchedSkills = result.matchedSkills;
    app.missingSkills = result.missingSkills;
    await app.save();

    ranked.push({
      application: app,
      matchScore: result.matchScore,
      explanation: result.explanation,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
    });
  }

  ranked.sort((a, b) => b.matchScore - a.matchScore);

  res.json({
    success: true,
    data: {
      ranked,
      disclaimer: aiService.AI_DISCLAIMER,
    },
  });
});

module.exports = {
  analyzeResumeEndpoint,
  matchJobEndpoint,
  skillGapEndpoint,
  recommendJobsEndpoint,
  generateJobDescriptionEndpoint,
  interviewQuestionsEndpoint,
  rankJobCandidatesEndpoint,
};
