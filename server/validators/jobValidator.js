const Joi = require('joi');

const jobBodySchema = Joi.object({
  title: Joi.string().trim().min(3).max(140).required(),
  description: Joi.string().trim().min(20).max(12000).required(),
  responsibilities: Joi.array().items(Joi.string().trim()).default([]),
  requirements: Joi.array().items(Joi.string().trim()).default([]),
  skillsRequired: Joi.array().items(Joi.string().trim()).min(1).required(),
  category: Joi.string().trim().required(),
  employmentType: Joi.string()
    .valid('full-time', 'part-time', 'contract', 'internship', 'freelance')
    .default('full-time'),
  workMode: Joi.string().valid('remote', 'hybrid', 'onsite').default('onsite'),
  location: Joi.string().trim().required(),
  experienceLevel: Joi.string().valid('entry', 'mid', 'senior', 'lead').default('mid'),
  minExperienceYears: Joi.number().min(0).max(50).default(0),
  maxExperienceYears: Joi.number().min(0).max(50).default(5),
  salaryMin: Joi.number().min(0).default(0),
  salaryMax: Joi.number().min(0).default(0),
  salaryCurrency: Joi.string().trim().max(10).default('USD'),
  openings: Joi.number().integer().min(1).max(500).default(1),
  deadline: Joi.date().iso().allow(null, ''),
  status: Joi.string().valid('draft', 'active', 'paused', 'expired', 'closed').default('active'),
});

const applyJobSchema = Joi.object({
  resumeId: Joi.string().allow(null, ''),
  coverLetter: Joi.string().trim().max(3000).allow('').default(''),
});

const updateApplicationStatusSchema = Joi.object({
  status: Joi.string()
    .valid('Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected')
    .required(),
  note: Joi.string().trim().max(1000).allow('').default(''),
  recruiterNotes: Joi.string().trim().max(2000).allow(''),
});

module.exports = {
  jobBodySchema,
  applyJobSchema,
  updateApplicationStatusSchema,
};
