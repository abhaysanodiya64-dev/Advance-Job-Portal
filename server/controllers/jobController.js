const Job = require('../models/Job');
const Company = require('../models/Company');
const RecruiterProfile = require('../models/RecruiterProfile');
const SavedJob = require('../models/SavedJob');
const Application = require('../models/Application');
const Review = require('../models/Review');
const Report = require('../models/Report');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { logActivity } = require('../utils/activityLogger');

const getJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 9);
  const {
    search,
    location,
    category,
    employmentType,
    workMode,
    experienceLevel,
    salaryMin,
    companyId,
    skills,
    sort = 'newest',
  } = req.query;

  const filter = { status: 'active' };

  if (search) {
    const matchingCompanies = await Company.find({
      name: { $regex: search, $options: 'i' },
    }).select('_id');
    const companyIds = matchingCompanies.map((c) => c._id);

    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { skillsRequired: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
      ...(companyIds.length ? [{ company: { $in: companyIds } }] : []),
    ];
  }

  if (location) {
    filter.location = { $regex: location, $options: 'i' };
  }
  if (category && category !== 'all') {
    filter.category = { $regex: `^${category}$`, $options: 'i' };
  }
  if (employmentType && employmentType !== 'all') {
    filter.employmentType = employmentType;
  }
  if (workMode && workMode !== 'all') {
    filter.workMode = workMode;
  }
  if (experienceLevel && experienceLevel !== 'all') {
    filter.experienceLevel = experienceLevel;
  }
  if (salaryMin) {
    filter.salaryMax = { $gte: Number(salaryMin) };
  }
  if (companyId) {
    filter.company = companyId;
  }
  if (skills) {
    const skillArr = skills.split(',').map((s) => s.trim()).filter(Boolean);
    if (skillArr.length) {
      filter.skillsRequired = { $in: skillArr.map((s) => new RegExp(s, 'i')) };
    }
  }

  let sortObj = { featured: -1, createdAt: -1 };
  if (sort === 'salary_high') sortObj = { salaryMax: -1, createdAt: -1 };
  else if (sort === 'salary_low') sortObj = { salaryMin: 1, createdAt: -1 };
  else if (sort === 'popular') sortObj = { applicationsCount: -1, viewsCount: -1 };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', 'name logo location industry verificationStatus')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter),
  ]);

  let savedJobIds = new Set();
  if (req.user) {
    const saved = await SavedJob.find({ user: req.user._id }).select('job');
    savedJobIds = new Set(saved.map((s) => String(s.job)));
  }

  const enriched = jobs.map((j) => ({
    ...j.toObject(),
    isSaved: savedJobIds.has(String(j._id)),
  }));

  res.json({
    success: true,
    data: {
      jobs: enriched,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

const getFeaturedJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ status: 'active' })
    .populate('company', 'name logo location industry verificationStatus')
    .sort({ featured: -1, applicationsCount: -1, createdAt: -1 })
    .limit(6);

  res.json({ success: true, data: { jobs } });
});

const getJobCategories = asyncHandler(async (req, res) => {
  const categories = await Job.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 12 },
  ]);

  res.json({
    success: true,
    data: {
      categories: categories.map((c) => ({ name: c._id, count: c.count })),
    },
  });
});

const getPublicCompanies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12);
  const filter = { verificationStatus: { $ne: 'rejected' } };
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.search) {
    filter.name = { $regex: req.query.search, $options: 'i' };
  }

  const [companies, total] = await Promise.all([
    Company.find(filter).sort({ featured: -1, createdAt: -1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);

  const companyIds = companies.map((c) => c._id);
  const jobCounts = await Job.aggregate([
    { $match: { company: { $in: companyIds }, status: 'active' } },
    { $group: { _id: '$company', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(jobCounts.map((j) => [String(j._id), j.count]));

  res.json({
    success: true,
    data: {
      companies: companies.map((c) => ({
        ...c.toObject(),
        openJobsCount: countMap[String(c._id)] || 0,
      })),
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found.', 404);

  const [jobs, reviews] = await Promise.all([
    Job.find({ company: company._id, status: 'active' }).sort({ createdAt: -1 }),
    Review.find({ company: company._id }).populate('author', 'name avatar').sort({ createdAt: -1 }),
  ]);

  res.json({
    success: true,
    data: { company, jobs, reviews },
  });
});

const addCompanyReview = asyncHandler(async (req, res) => {
  const { rating, title, comment, pros, cons } = req.body;
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError('Company not found.', 404);

  const review = await Review.findOneAndUpdate(
    { company: company._id, author: req.user._id },
    { rating, title, comment, pros, cons },
    { new: true, upsert: true, runValidators: true }
  ).populate('author', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Company review submitted.',
    data: { review },
  });
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate(
    'company',
    'name logo location industry companySize website description benefits verificationStatus'
  );
  if (!job || job.status === 'removed') {
    throw new AppError('Job posting not found.', 404);
  }

  await Job.findByIdAndUpdate(job._id, { $inc: { viewsCount: 1 } });

  let hasApplied = false;
  let isSaved = false;
  let userApplication = null;

  if (req.user) {
    const [app, saved] = await Promise.all([
      Application.findOne({ job: job._id, applicant: req.user._id }),
      SavedJob.findOne({ job: job._id, user: req.user._id }),
    ]);
    hasApplied = Boolean(app && app.status !== 'Withdrawn');
    userApplication = app;
    isSaved = Boolean(saved);
  }

  res.json({
    success: true,
    data: {
      job,
      hasApplied,
      isSaved,
      userApplication,
    },
  });
});

const createJob = asyncHandler(async (req, res) => {
  const recruiterProfile = await RecruiterProfile.findOne({ user: req.user._id });
  const company =
    (recruiterProfile?.company && (await Company.findById(recruiterProfile.company))) ||
    (await Company.findOne({ owner: req.user._id }));

  if (!company) {
    throw new AppError('Please create your company profile before posting a job.', 400);
  }

  const job = await Job.create({
    ...req.body,
    recruiter: req.user._id,
    company: company._id,
  });

  await job.populate('company', 'name logo location verificationStatus');

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'JOB_CREATED',
    entityType: 'Job',
    entityId: job._id,
    description: `Posted job "${job.title}" at ${company.name}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Job posted successfully.',
    data: { job },
  });
});

const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to edit this job.', 403);
  }

  Object.assign(job, req.body);
  await job.save();
  await job.populate('company', 'name logo location verificationStatus');

  res.json({
    success: true,
    message: 'Job updated successfully.',
    data: { job },
  });
});

const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to delete this job.', 403);
  }

  job.status = 'removed';
  await job.save();

  res.json({
    success: true,
    message: 'Job posting removed.',
  });
});

const reportEntity = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  if (targetType === 'job') {
    await Job.findByIdAndUpdate(targetId, { isFlagged: true });
  }

  res.status(201).json({
    success: true,
    message: 'Report submitted to moderation team.',
    data: { report },
  });
});

module.exports = {
  getJobs,
  getFeaturedJobs,
  getJobCategories,
  getPublicCompanies,
  getCompanyById,
  addCompanyReview,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  reportEntity,
};
