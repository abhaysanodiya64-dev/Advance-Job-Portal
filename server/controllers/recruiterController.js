const Company = require('../models/Company');
const RecruiterProfile = require('../models/RecruiterProfile');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const Resume = require('../models/Resume');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadFile, deleteFile } = require('../services/storageService');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const getRecruiterContext = asyncHandler(async (req, res) => {
  let recruiterProfile = await RecruiterProfile.findOne({ user: req.user._id }).populate('company');
  if (!recruiterProfile) {
    recruiterProfile = await RecruiterProfile.create({ user: req.user._id });
  }
  const company = recruiterProfile.company || (await Company.findOne({ owner: req.user._id }));

  res.json({
    success: true,
    data: {
      recruiterProfile,
      company,
    },
  });
});

const updateRecruiterProfile = asyncHandler(async (req, res) => {
  const { name, phone, designation, department, bio, linkedinUrl } = req.body;
  if (name || phone !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(name ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
    });
  }

  const profile = await RecruiterProfile.findOneAndUpdate(
    { user: req.user._id },
    { designation, department, bio, linkedinUrl },
    { new: true, upsert: true }
  ).populate('company');

  res.json({
    success: true,
    message: 'Recruiter profile updated.',
    data: { recruiterProfile: profile },
  });
});

const upsertCompany = asyncHandler(async (req, res) => {
  const { name, industry, companySize, foundedYear, website, location, description, benefits } =
    req.body;

  let company = await Company.findOne({ owner: req.user._id });
  if (!company) {
    company = await Company.create({
      owner: req.user._id,
      name,
      industry,
      companySize,
      foundedYear,
      website,
      location,
      description,
      benefits: Array.isArray(benefits) ? benefits : [],
    });
  } else {
    company.name = name || company.name;
    company.industry = industry || company.industry;
    company.companySize = companySize || company.companySize;
    if (foundedYear !== undefined) company.foundedYear = foundedYear;
    if (website !== undefined) company.website = website;
    company.location = location || company.location;
    company.description = description || company.description;
    if (Array.isArray(benefits)) company.benefits = benefits;
    await company.save();
  }

  await RecruiterProfile.findOneAndUpdate(
    { user: req.user._id },
    { company: company._id },
    { upsert: true }
  );

  res.json({
    success: true,
    message: 'Company profile saved.',
    data: { company },
  });
});

const uploadCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please choose a company logo image.', 400);
  }

  const company = await Company.findOne({ owner: req.user._id });
  if (!company) {
    throw new AppError('Create your company profile before uploading a logo.', 400);
  }

  if (company.logo?.publicId) {
    await deleteFile(company.logo.publicId, 'image');
  }

  const uploaded = await uploadFile(req.file, 'company-logos', 'image');
  company.logo = uploaded;
  await company.save();

  res.json({
    success: true,
    message: 'Company logo updated.',
    data: { logo: uploaded, company },
  });
});

const getRecruiterJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 10);
  const filter = { recruiter: req.user._id, status: { $ne: 'removed' } };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    filter.title = { $regex: req.query.search, $options: 'i' };
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter).populate('company', 'name logo verificationStatus').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Job.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      jobs,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

const getCandidateProfile = asyncHandler(async (req, res) => {
  const { candidateId } = req.params;
  const user = await User.findById(candidateId).select('name email avatar phone createdAt');
  if (!user) throw new AppError('Candidate not found.', 404);

  const [profile, resumes, applications] = await Promise.all([
    JobSeekerProfile.findOne({ user: candidateId }).populate('primaryResume'),
    Resume.find({ user: candidateId }).sort({ isPrimary: -1, createdAt: -1 }),
    Application.find({ applicant: candidateId, recruiter: req.user._id }).populate('job', 'title'),
  ]);

  res.json({
    success: true,
    data: {
      candidate: user,
      profile,
      resumes,
      applicationsWithRecruiter: applications,
    },
  });
});

const getRecruiterAnalytics = asyncHandler(async (req, res) => {
  const recruiterId = req.user._id;
  const [jobs, applications, interviews, company] = await Promise.all([
    Job.find({ recruiter: recruiterId, status: { $ne: 'removed' } }),
    Application.find({ recruiter: recruiterId }).populate('job', 'title category'),
    Interview.find({ recruiter: recruiterId }).sort({ scheduledAt: 1 }).populate('candidate', 'name email avatar').populate('job', 'title'),
    Company.findOne({ owner: recruiterId }),
  ]);

  const activeJobs = jobs.filter((j) => j.status === 'active').length;
  const totalViews = jobs.reduce((sum, j) => sum + (j.viewsCount || 0), 0);

  const pipelineCounts = applications.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const pipelineChart = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Rejected',
  ].map((stage) => ({
    stage,
    count: pipelineCounts[stage] || 0,
  }));

  // Monthly application trend (last 6 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = {};
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    monthlyMap[key] = { month: key, applications: 0, shortlisted: 0 };
  }

  for (const app of applications) {
    const d = new Date(app.createdAt);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (monthlyMap[key]) {
      monthlyMap[key].applications += 1;
      if (['Shortlisted', 'Interview Scheduled', 'Selected'].includes(app.status)) {
        monthlyMap[key].shortlisted += 1;
      }
    }
  }

  const jobPerformance = jobs
    .slice(0, 6)
    .map((j) => ({
      title: j.title.length > 22 ? `${j.title.slice(0, 20)}..` : j.title,
      views: j.viewsCount || 0,
      applications: j.applicationsCount || 0,
    }));

  res.json({
    success: true,
    data: {
      company,
      stats: {
        totalJobs: jobs.length,
        activeJobs,
        totalApplications: applications.length,
        shortlistedCount: (pipelineCounts['Shortlisted'] || 0) + (pipelineCounts['Interview Scheduled'] || 0),
        selectedCount: pipelineCounts['Selected'] || 0,
        totalViews,
        upcomingInterviews: interviews.filter((i) => i.status === 'scheduled' && new Date(i.scheduledAt) >= new Date()).length,
      },
      pipelineChart,
      monthlyTrends: Object.values(monthlyMap),
      jobPerformance,
      upcomingInterviews: interviews.filter((i) => i.status === 'scheduled').slice(0, 6),
    },
  });
});

module.exports = {
  getRecruiterContext,
  updateRecruiterProfile,
  upsertCompany,
  uploadCompanyLogo,
  getRecruiterJobs,
  getCandidateProfile,
  getRecruiterAnalytics,
};
