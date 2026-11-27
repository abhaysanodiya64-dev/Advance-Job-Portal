const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, trim: true, default: '' },
    startYear: { type: Number },
    endYear: { type: Number },
    grade: { type: String, trim: true, default: '' },
    current: { type: Boolean, default: false },
  },
  { _id: true }
);

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true },
    endDate: { type: String, trim: true },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const jobSeekerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    skills: {
      type: [String],
      default: [],
      index: true,
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    expectedSalary: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
    },
    preferredWorkMode: {
      type: String,
      enum: ['remote', 'hybrid', 'onsite', 'any'],
      default: 'any',
    },
    preferredJobTypes: {
      type: [String],
      default: ['full-time'],
    },
    education: {
      type: [educationSchema],
      default: [],
    },
    experience: {
      type: [experienceSchema],
      default: [],
    },
    portfolioUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    primaryResume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    openToWork: {
      type: Boolean,
      default: true,
    },
    profileCompleteness: {
      type: Number,
      min: 0,
      max: 100,
      default: 20,
    },
  },
  {
    timestamps: true,
  }
);

jobSeekerProfileSchema.pre('save', function (next) {
  let score = 20;
  if (this.headline) score += 10;
  if (this.bio) score += 10;
  if (this.location) score += 10;
  if (this.skills && this.skills.length > 0) score += 15;
  if (this.education && this.education.length > 0) score += 15;
  if (this.experience && this.experience.length > 0) score += 10;
  if (this.primaryResume) score += 10;
  this.profileCompleteness = Math.min(100, score);
  next();
});

module.exports = mongoose.model('JobSeekerProfile', jobSeekerProfileSchema);
