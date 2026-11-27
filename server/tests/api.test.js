const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../app');
const aiService = require('../services/aiService');
const { signAccessToken, verifyAccessToken } = require('../utils/jwt');
const { registerSchema, loginSchema } = require('../validators/authValidator');

test('JWT access token sign and verify round-trip', () => {
  const token = signAccessToken({ _id: '65f1a2b3c4d5e6f7a8b9c0d1', role: 'jobseeker', email: 'test@smarthire.io' });
  const decoded = verifyAccessToken(token);
  assert.equal(decoded.role, 'jobseeker');
  assert.equal(decoded.email, 'test@smarthire.io');
});

test('Auth validators reject invalid input and accept valid input', () => {
  const bad = registerSchema.validate({ name: 'A', email: 'not-an-email', password: '123' });
  assert.ok(bad.error);

  const good = loginSchema.validate({ email: 'Seeker@SmartHire.io', password: 'Password@123' });
  assert.equal(good.error, undefined);
  assert.equal(good.value.email, 'seeker@smarthire.io');
});

test('AI resume analyzer & job matcher fallback return structured insights with disclaimer', async () => {
  const resumeResult = await aiService.analyzeResume({
    resumeText:
      'Built scalable React, Node.js, Express, and MongoDB applications. Reduced latency by 35% and deployed Docker containers on AWS.',
    skills: ['React', 'Node.js', 'MongoDB'],
    targetRole: 'Full Stack MERN Developer',
  });

  assert.ok(resumeResult.overallScore >= 40 && resumeResult.overallScore <= 100);
  assert.ok(Array.isArray(resumeResult.strengths) && resumeResult.strengths.length > 0);
  assert.ok(resumeResult.disclaimer.includes('never constitute'));

  const matchResult = await aiService.matchResumeToJob({
    resumeText: 'Experienced in React, Node.js, MongoDB, Tailwind CSS, Docker.',
    candidateSkills: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
    candidateYears: 3,
    job: {
      title: 'MERN Stack Engineer',
      description: 'Looking for React, Node.js, MongoDB, and Kubernetes experience.',
      skillsRequired: ['React', 'Node.js', 'MongoDB', 'Kubernetes'],
      minExperienceYears: 2,
    },
  });

  assert.ok(matchResult.matchScore >= 50);
  assert.ok(matchResult.matchedSkills.includes('React'));
  assert.ok(matchResult.missingSkills.includes('Kubernetes'));
});

test('Express API health endpoint responds 200 and protected route rejects unauthenticated access', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.service, 'SmartHire API');

    const protectedRes = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
    assert.equal(protectedRes.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
