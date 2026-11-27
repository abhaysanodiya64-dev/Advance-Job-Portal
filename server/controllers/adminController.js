const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../utils/activityLogger');

const getAdminAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalJobSeekers,
    totalRecruiters,
    totalCompanies,
    pendingCompanies,
    totalJobs,
    activeJobs,
    totalApplications,
    openReports,
    categoryDist,
    appStatusDist,
    usersForTrend,
    appsForTrend,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'jobseeker' }),
    User.countDocuments({ role: 'recruiter' }),
    Company.countDocuments(),
    Company.countDocuments({ verificationStatus: 'pending' }),
    Job.countDocuments({ status: { $ne: 'removed' } }),
    Job.countDocuments({ status: 'active' }),
    Application.countDocuments(),
    Report.countDocuments({ status: { $in: ['open', 'investigating'] } }),
    Job.aggregate([
      { $match: { status: { $ne: 'removed' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    User.find({}, 'createdAt role'),
    Application.find({}, 'createdAt'),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = {};
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    monthlyMap[key] = { month: key, users: 0, applications: 0 };
  }

  for (const u of usersForTrend) {
    const d = new Date(u.createdAt);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (monthlyMap[key]) monthlyMap[key].users += 1;
  }
  for (const a of appsForTrend) {
    const d = new Date(a.createdAt);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (monthlyMap[key]) monthlyMap[key].applications += 1;
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalJobSeekers,
        totalRecruiters,
        totalCompanies,
        pendingCompanies,
        totalJobs,
        activeJobs,
        totalApplications,
        openReports,
      },
      monthlyTrends: Object.values(monthlyMap),
      categoryDistribution: categoryDist.map((c) => ({ name: c._id, value: c.count })),
      applicationStatusDistribution: appStatusDist.map((s) => ({ name: s._id, value: s.count })),
    },
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = {};
  if (req.query.role && req.query.role !== 'all') filter.role = req.query.role;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { users, pagination: buildPaginationMeta(total, page, limit) },
  });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (String(user._id) === String(req.user._id)) {
    throw new AppError('You cannot suspend your own administrator account.', 400);
  }

  user.status = req.body.status || (user.status === 'active' ? 'suspended' : 'active');
  await user.save();

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: user.status === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
    entityType: 'User',
    entityId: user._id,
    description: `Admin set ${user.email} status to ${user.status}.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `User account ${user.status}.`,
    data: { user },
  });
});

const getCompaniesAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = {};
  if (req.query.verificationStatus && req.query.verificationStatus !== 'all') {
    filter.verificationStatus = req.query.verificationStatus;
  }
  if (req.query.search) {
    filter.name = { $regex: req.query.search, $options: 'i' };
  }

  const [companies, total] = await Promise.all([
    Company.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { companies, pagination: buildPaginationMeta(total, page, limit) },
  });
});

const verifyCompany = asyncHandler(async (req, res) => {
  const { verificationStatus, verificationNotes, featured } = req.body;
  const company = await Company.findById(req.params.id).populate('owner', 'email name');
  if (!company) throw new AppError('Company not found.', 404);

  if (verificationStatus) company.verificationStatus = verificationStatus;
  if (verificationNotes !== undefined) company.verificationNotes = verificationNotes;
  if (featured !== undefined) company.featured = Boolean(featured);
  await company.save();

  await createNotification({
    recipientId: company.owner._id,
    senderId: req.user._id,
    type: 'company_verification',
    title: `Company Verification: ${company.verificationStatus.toUpperCase()}`,
    message: `Your company "${company.name}" verification status is now ${company.verificationStatus}.${verificationNotes ? ` Note: ${verificationNotes}` : ''}`,
    link: '/recruiter/company',
    emailTo: company.owner.email,
  });

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: 'COMPANY_VERIFICATION_UPDATED',
    entityType: 'Company',
    entityId: company._id,
    description: `Company "${company.name}" marked as ${company.verificationStatus}.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `Company updated (${company.verificationStatus}).`,
    data: { company },
  });
});

const getAllJobsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.flagged === 'true') filter.isFlagged = true;
  if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', 'name verificationStatus')
      .populate('recruiter', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { jobs, pagination: buildPaginationMeta(total, page, limit) },
  });
});

const moderateJob = asyncHandler(async (req, res) => {
  const { status, featured, isFlagged } = req.body;
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found.', 404);

  if (status) job.status = status;
  if (featured !== undefined) job.featured = Boolean(featured);
  if (isFlagged !== undefined) job.isFlagged = Boolean(isFlagged);
  await job.save();

  await logActivity({
    actor: req.user._id,
    actorRole: 'admin',
    action: 'JOB_MODERATED',
    entityType: 'Job',
    entityId: job._id,
    description: `Moderated job "${job.title}" -> status: ${job.status}.`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Job moderation updated.', data: { job } });
});

const getAllApplicationsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('applicant', 'name email')
      .populate('job', 'title')
      .populate('company', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { applications, pagination: buildPaginationMeta(total, page, limit) },
  });
});

const getReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15);
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate('reporter', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Report.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { reports, pagination: buildPaginationMeta(total, page, limit) },
  });
});

const updateReport = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      status,
      adminNotes,
      resolvedBy: req.user._id,
    },
    { new: true }
  );
  if (!report) throw new AppError('Report not found.', 404);

  res.json({ success: true, message: 'Report updated.', data: { report } });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20);
  const [logs, total] = await Promise.all([
    ActivityLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(),
  ]);

  res.json({
    success: true,
    data: { logs, pagination: buildPaginationMeta(total, page, limit) },
  });
});

module.exports = {
  getAdminAnalytics,
  getUsers,
  toggleUserStatus,
  getCompaniesAdmin,
  verifyCompany,
  getAllJobsAdmin,
  moderateJob,
  getAllApplicationsAdmin,
  getReports,
  updateReport,
  getActivityLogs,
};
