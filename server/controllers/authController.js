const crypto = require('crypto');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const RecruiterProfile = require('../models/RecruiterProfile');
const Company = require('../models/Company');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
} = require('../utils/jwt');
const { sendEmail } = require('../config/mailer');
const { logActivity } = require('../utils/activityLogger');

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  phone: user.phone,
  isEmailVerified: user.isEmailVerified,
  status: user.status,
  createdAt: user.createdAt,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, companyName } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const rawVerificationToken = crypto.randomBytes(32).toString('hex');
  const hashedVerificationToken = crypto
    .createHash('sha256')
    .update(rawVerificationToken)
    .digest('hex');

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'jobseeker',
    phone: phone || '',
    emailVerificationToken: hashedVerificationToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  if (user.role === 'jobseeker') {
    await JobSeekerProfile.create({ user: user._id });
  } else if (user.role === 'recruiter') {
    let company = null;
    if (companyName) {
      company = await Company.create({
        owner: user._id,
        name: companyName,
        industry: 'Technology',
        location: 'Remote',
        description: `${companyName} is hiring top talent on SmartHire.`,
      });
    }
    await RecruiterProfile.create({
      user: user._id,
      company: company ? company._id : null,
    });
  }

  const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email/${rawVerificationToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your SmartHire account',
    text: `Welcome to SmartHire, ${user.name}! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to <strong>SmartHire</strong>, ${user.name}!</p><p>Please verify your email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokens = [refreshToken];
  user.lastLoginAt = new Date();
  await user.save();

  setRefreshCookie(res, refreshToken);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    description: `${user.name} (${user.role}) registered.`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email address.',
    data: {
      user: formatUserResponse(user),
      accessToken,
      verificationPreviewToken: process.env.NODE_ENV !== 'production' ? rawVerificationToken : undefined,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.status === 'suspended') {
    throw new AppError('Your account has been suspended. Contact administrator.', 403);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
  user.lastLoginAt = new Date();
  await user.save();

  setRefreshCookie(res, refreshToken);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    description: `${user.name} logged in.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      user: formatUserResponse(user),
      accessToken,
    },
  });
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.smarthire_refresh || req.body?.refreshToken;
  if (!token) {
    throw new AppError('Refresh token missing.', 401);
  }

  const decoded = verifyRefreshToken(token);
  const user = await User.findById(decoded.id).select('+refreshTokens');

  if (!user || !user.refreshTokens.includes(token)) {
    throw new AppError('Invalid or revoked refresh token.', 401);
  }
  if (user.status === 'suspended') {
    throw new AppError('Account is suspended.', 403);
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);

  user.refreshTokens = [
    ...user.refreshTokens.filter((t) => t !== token).slice(-4),
    newRefreshToken,
  ];
  await user.save();

  setRefreshCookie(res, newRefreshToken);

  res.json({
    success: true,
    data: {
      accessToken: newAccessToken,
      user: formatUserResponse(user),
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.smarthire_refresh;
  if (token && req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: token },
    });
  }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const hashed = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw new AppError('Email verification token is invalid or has expired.', 400);
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully! You can now enjoy full access.',
  });
});

const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isEmailVerified) {
    return res.json({ success: true, message: 'Email is already verified.' });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.emailVerificationToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'SmartHire Email Verification',
    text: `Verify your email: ${verifyUrl}`,
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your SmartHire email.</p>`,
  });

  res.json({
    success: true,
    message: 'Verification email sent.',
    data: {
      verificationPreviewToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'SmartHire Password Reset',
    text: `Reset your password here (valid for 1 hour): ${resetUrl}`,
    html: `<p>Reset your SmartHire password by clicking <a href="${resetUrl}">Reset Password</a>.</p>`,
  });

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
    data: {
      resetPreviewToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashed = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = [];
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successful. Please log in with your new password.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: formatUserResponse(req.user),
    },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully.' });
});

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getMe,
  changePassword,
};
