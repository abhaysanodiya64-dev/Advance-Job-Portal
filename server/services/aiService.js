const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'React.js', 'Next.js', 'Vue', 'Angular',
  'Node.js', 'Express', 'Express.js', 'Python', 'Django', 'Flask', 'FastAPI',
  'Java', 'Spring Boot', 'Go', 'Rust', 'C++', 'C#', '.NET',
  'MongoDB', 'Mongoose', 'PostgreSQL', 'MySQL', 'Redis', 'GraphQL', 'REST API',
  'Tailwind CSS', 'CSS', 'HTML', 'Redux', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
  'CI/CD', 'Git', 'GitHub', 'Linux', 'Microservices', 'Socket.IO', 'JWT',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'NLP', 'LLM', 'Data Science',
  'SQL', 'Pandas', 'NumPy', 'Tableau', 'Power BI', 'Figma', 'UI/UX', 'Agile', 'Scrum',
  'Jest', 'Cypress', 'Playwright', 'Testing', 'System Design',
];

const AI_DISCLAIMER =
  'AI insights and compatibility scores are decision-support estimates only and never constitute an automated or guaranteed hiring decision.';

const normalizeSkill = (s = '') => s.trim().toLowerCase();

const extractSkillsFromText = (text = '') => {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found = [];
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.push(skill);
    }
  }
  return Array.from(new Set(found));
};

const callExternalLLM = async (prompt) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const provider = (process.env.AI_PROVIDER || (geminiKey ? 'gemini' : 'openai')).toLowerCase();

  if (provider === 'gemini' && geminiKey) {
    const model = process.env.AI_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${prompt}\n\nRespond ONLY with valid JSON.` }] }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API returned ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(rawText);
  }

  if (openaiKey) {
    const model = process.env.AI_MODEL && !process.env.AI_MODEL.includes('gemini')
      ? process.env.AI_MODEL
      : 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are SmartHire AI, an expert career and recruitment assistant. Always return valid JSON.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API returned ${res.status}`);
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content || '';
    return JSON.parse(rawText);
  }

  return null;
};

const analyzeResume = async ({ resumeText = '', skills = [], targetRole = '' }) => {
  const combinedSkills = Array.from(
    new Set([...skills, ...extractSkillsFromText(resumeText)])
  );

  try {
    const llmResult = await callExternalLLM(
      `Analyze this resume for target role "${targetRole || 'Software / Tech Professional'}".
Skills listed: ${combinedSkills.join(', ')}.
Resume text:
${resumeText.slice(0, 5000)}

Return JSON with keys:
- overallScore (integer 0-100)
- summary (string)
- detectedSkills (array of strings)
- strengths (array of 3-5 strings)
- weaknesses (array of 2-4 strings)
- suggestions (array of 4-6 actionable improvement strings)
- sectionFeedback (object with keys impact, formatting, keywords, clarity as short strings)`
    );
    if (llmResult && typeof llmResult.overallScore === 'number') {
      return {
        ...llmResult,
        detectedSkills: llmResult.detectedSkills?.length ? llmResult.detectedSkills : combinedSkills,
        provider: 'ai-llm',
        disclaimer: AI_DISCLAIMER,
      };
    }
  } catch (err) {
    console.warn('AI analyzeResume fallback active:', err.message);
  }

  // Intelligent heuristic fallback
  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+%|\$\d+|\d+\+|\d+x/i.test(resumeText);
  const hasActionVerbs = /(built|designed|implemented|led|optimized|developed|deployed|architected|improved|reduced)/i.test(resumeText);
  const hasContact = /(@|linkedin|github|portfolio)/i.test(resumeText);

  let score = 45;
  score += Math.min(20, combinedSkills.length * 2.5);
  if (wordCount >= 180) score += 10;
  if (hasMetrics) score += 10;
  if (hasActionVerbs) score += 8;
  if (hasContact) score += 7;
  score = Math.min(96, Math.round(score));

  const strengths = [];
  if (combinedSkills.length >= 5) {
    strengths.push(`Strong technical stack detected (${combinedSkills.slice(0, 6).join(', ')}).`);
  }
  if (hasActionVerbs) {
    strengths.push('Uses strong ownership and engineering action verbs.');
  }
  if (hasMetrics) {
    strengths.push('Includes quantifiable metrics and measurable outcomes.');
  }
  if (wordCount >= 150) {
    strengths.push('Provides solid detail and context across experience or projects.');
  }
  if (strengths.length === 0) {
    strengths.push('Clear foundational structure ready for role-specific tailoring.');
  }

  const weaknesses = [];
  if (!hasMetrics) weaknesses.push('Lacks quantifiable impact metrics (e.g., latency reduced by 35%, 10k+ users).');
  if (combinedSkills.length < 5) weaknesses.push('Limited keyword coverage for modern ATS filters.');
  if (wordCount < 150) weaknesses.push('Resume content is brief; expand project outcomes and technical depth.');
  if (!hasContact) weaknesses.push('Missing links to GitHub, LinkedIn, or portfolio.');

  const suggestions = [
    'Quantify achievements in each role with concrete percentages, user scale, or performance gains.',
    targetRole
      ? `Tailor your top summary and bullet points specifically toward "${targetRole}" responsibilities.`
      : 'Add a concise 2-3 sentence professional summary aligned to your target role.',
    'Group skills into clear categories (Frontend, Backend, Databases, Cloud/DevOps) for faster recruiter scanning.',
    'Include live demo or GitHub repository links for your top 2-3 technical projects.',
    'Ensure consistent reverse-chronological formatting and ATS-friendly standard section headings.',
  ];

  return {
    overallScore: score,
    summary: `Analyzed ${wordCount} words and detected ${combinedSkills.length} technical skills. Overall readiness is ${score}/100.`,
    detectedSkills: combinedSkills,
    strengths,
    weaknesses,
    suggestions,
    sectionFeedback: {
      impact: hasMetrics ? 'Good use of measurable outcomes.' : 'Add numbers and percentages to highlight impact.',
      formatting: wordCount >= 150 ? 'Well-proportioned length.' : 'Expand bullet points with STAR methodology.',
      keywords: `${combinedSkills.length} relevant industry keywords identified.`,
      clarity: hasActionVerbs ? 'Strong active voice throughout.' : 'Start bullets with strong action verbs.',
    },
    provider: 'smart-heuristic-fallback',
    disclaimer: AI_DISCLAIMER,
  };
};

const matchResumeToJob = async ({ resumeText = '', candidateSkills = [], candidateYears = 0, job }) => {
  const jobSkills = Array.isArray(job?.skillsRequired) ? job.skillsRequired : [];
  const extractedFromResume = extractSkillsFromText(resumeText);
  const allCandidateSkills = Array.from(new Set([...candidateSkills, ...extractedFromResume]));
  const normalizedCandidate = new Set(allCandidateSkills.map(normalizeSkill));

  const matchedSkills = [];
  const missingSkills = [];

  for (const reqSkill of jobSkills) {
    const norm = normalizeSkill(reqSkill);
    const found =
      normalizedCandidate.has(norm) ||
      Array.from(normalizedCandidate).some((cs) => cs.includes(norm) || norm.includes(cs));
    if (found) matchedSkills.push(reqSkill);
    else missingSkills.push(reqSkill);
  }

  try {
    const llmResult = await callExternalLLM(
      `Compare candidate profile with job description and return a compatibility assessment.
Job Title: ${job.title}
Required Skills: ${jobSkills.join(', ')}
Experience Required: ${job.minExperienceYears || 0}-${job.maxExperienceYears || 5} years
Job Description: ${(job.description || '').slice(0, 2000)}

Candidate Skills: ${allCandidateSkills.join(', ')}
Candidate Experience Years: ${candidateYears}
Candidate Resume Text: ${resumeText.slice(0, 3000)}

Return JSON with keys:
- matchScore (integer 0-100)
- matchedSkills (array of strings)
- missingSkills (array of strings)
- explanation (string explaining score clearly)
- recommendations (array of 3 strings to improve match)`
    );

    if (llmResult && typeof llmResult.matchScore === 'number') {
      return {
        ...llmResult,
        provider: 'ai-llm',
        disclaimer: AI_DISCLAIMER,
      };
    }
  } catch (err) {
    console.warn('AI matchResumeToJob fallback active:', err.message);
  }

  const skillRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.65;
  const minExp = Number(job?.minExperienceYears || 0);
  const expScore =
    minExp === 0 ? 1 : Math.min(1, Number(candidateYears || 0) / minExp);

  // Text keyword overlap with description
  const jobWords = new Set(
    `${job?.title || ''} ${job?.description || ''}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3)
  );
  const resumeWords = resumeText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);
  const overlapCount = resumeWords.filter((w) => jobWords.has(w)).length;
  const textSignal = Math.min(1, overlapCount / 18);

  const matchScore = Math.min(
    98,
    Math.max(15, Math.round(skillRatio * 65 + expScore * 20 + textSignal * 15))
  );

  const explanation = `Matched ${matchedSkills.length} of ${jobSkills.length || 1} core required skills (${Math.round(
    skillRatio * 100
  )}% skill coverage), combined with ${candidateYears || 0} year(s) of experience against the ${minExp}+ year benchmark.`;

  const recommendations = missingSkills.length
    ? [
        `Gain or highlight practical experience in: ${missingSkills.slice(0, 4).join(', ')}.`,
        'Mirror exact terminology from the job responsibilities in your project bullets.',
        'Include a brief cover letter explaining transferable architectural experience.',
      ]
    : [
        'Your core skills align closely—highlight measurable project impact for each matched skill.',
        'Prepare system design and practical scenario examples around the primary tech stack.',
        'Submit your application early with a tailored summary.',
      ];

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    explanation,
    recommendations,
    provider: 'smart-heuristic-fallback',
    disclaimer: AI_DISCLAIMER,
  };
};

const analyzeSkillGap = async ({ candidateSkills = [], resumeText = '', targetRole = '', job = null }) => {
  const combinedSkills = Array.from(
    new Set([...candidateSkills, ...extractSkillsFromText(resumeText)])
  );

  const roleDefaults = {
    'full stack': ['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Docker', 'AWS', 'Testing'],
    frontend: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'Testing', 'Figma', 'REST API'],
    backend: ['Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'Redis', 'Docker', 'AWS', 'System Design'],
    'data scientist': ['Python', 'Machine Learning', 'SQL', 'Pandas', 'NumPy', 'TensorFlow', 'NLP'],
    devops: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Linux', 'Git'],
  };

  let targetSkills = job?.skillsRequired?.length ? job.skillsRequired : null;
  if (!targetSkills) {
    const key = Object.keys(roleDefaults).find((k) => targetRole.toLowerCase().includes(k));
    targetSkills = key ? roleDefaults[key] : ['React', 'Node.js', 'TypeScript', 'MongoDB', 'Docker', 'AWS', 'System Design'];
  }

  try {
    const llmResult = await callExternalLLM(
      `Perform a Skill Gap Analysis for target role "${job?.title || targetRole || 'Full Stack Developer'}".
Candidate Skills: ${combinedSkills.join(', ')}
Target Skills: ${targetSkills.join(', ')}

Return JSON with keys:
- readinessPercentage (integer 0-100)
- currentStrengths (array of strings)
- skillGaps (array of objects: { skill, priority: "High"|"Medium"|"Low", learningPath: string, estimatedWeeks: number })
- summary (string)`
    );
    if (llmResult && typeof llmResult.readinessPercentage === 'number') {
      return {
        ...llmResult,
        provider: 'ai-llm',
        disclaimer: AI_DISCLAIMER,
      };
    }
  } catch (err) {
    console.warn('AI analyzeSkillGap fallback active:', err.message);
  }

  const normCandidate = new Set(combinedSkills.map(normalizeSkill));
  const currentStrengths = targetSkills.filter((s) => normCandidate.has(normalizeSkill(s)));
  const missing = targetSkills.filter((s) => !normCandidate.has(normalizeSkill(s)));

  const readinessPercentage = targetSkills.length
    ? Math.round((currentStrengths.length / targetSkills.length) * 100)
    : 50;

  const skillGaps = missing.map((skill, idx) => ({
    skill,
    priority: idx < 2 ? 'High' : idx < 4 ? 'Medium' : 'Low',
    learningPath: `Build a hands-on mini-project integrating ${skill} with real tests and documentation.`,
    estimatedWeeks: idx < 2 ? 2 : 1,
  }));

  return {
    readinessPercentage,
    currentStrengths,
    skillGaps,
    summary: `You currently cover ${currentStrengths.length} out of ${targetSkills.length} benchmark skills (${readinessPercentage}% readiness) for ${job?.title || targetRole || 'your target role'}.`,
    provider: 'smart-heuristic-fallback',
    disclaimer: AI_DISCLAIMER,
  };
};

const recommendJobs = async ({ profile, resumeText = '', jobs = [] }) => {
  const candidateSkills = profile?.skills || [];
  const candidateYears = profile?.experienceYears || 0;

  const scored = await Promise.all(
    jobs.map(async (job) => {
      const jobSkills = job.skillsRequired || [];
      const normCandidate = new Set(
        [...candidateSkills, ...extractSkillsFromText(resumeText)].map(normalizeSkill)
      );
      const matchedSkills = jobSkills.filter((s) => normCandidate.has(normalizeSkill(s)));
      const missingSkills = jobSkills.filter((s) => !normCandidate.has(normalizeSkill(s)));
      const skillRatio = jobSkills.length ? matchedSkills.length / jobSkills.length : 0.5;
      const modeBonus =
        profile?.preferredWorkMode &&
        (profile.preferredWorkMode === 'any' || profile.preferredWorkMode === job.workMode)
          ? 12
          : 0;
      const expBonus =
        candidateYears >= (job.minExperienceYears || 0) ? 15 : 5;

      const score = Math.min(97, Math.round(skillRatio * 70 + modeBonus + expBonus));
      return {
        job,
        matchScore: score,
        matchedSkills,
        missingSkills,
        reason: matchedSkills.length
          ? `Matches ${matchedSkills.length} key skills (${matchedSkills.slice(0, 3).join(', ')}) and fits your experience level.`
          : `Aligned with ${job.category} opportunities in ${job.workMode} mode.`,
      };
    })
  );

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return {
    recommendations: scored,
    disclaimer: AI_DISCLAIMER,
  };
};

const generateJobDescription = async ({
  title,
  companyName = 'Our Company',
  industry = 'Technology',
  skills = [],
  experienceLevel = 'mid',
  workMode = 'hybrid',
  employmentType = 'full-time',
}) => {
  try {
    const llmResult = await callExternalLLM(
      `Generate a professional, inclusive job description for:
Title: ${title}
Company: ${companyName}
Industry: ${industry}
Skills: ${skills.join(', ')}
Experience Level: ${experienceLevel}
Work Mode: ${workMode}
Employment Type: ${employmentType}

Return JSON with keys:
- description (string, 2-3 engaging paragraphs)
- responsibilities (array of 5-6 concise bullet strings)
- requirements (array of 5-6 concise bullet strings)
- suggestedSkills (array of 6-8 skill strings)`
    );
    if (llmResult && llmResult.description) {
      return { ...llmResult, provider: 'ai-llm' };
    }
  } catch (err) {
    console.warn('AI generateJobDescription fallback active:', err.message);
  }

  const skillsList = skills.length ? skills : ['JavaScript', 'React', 'Node.js', 'REST APIs', 'Git'];
  return {
    description: `${companyName} is seeking a motivated ${title} (${experienceLevel}-level, ${employmentType}, ${workMode}) to join our ${industry} team. You will collaborate cross-functionally with product, design, and engineering stakeholders to build scalable, reliable, and user-centric solutions.\n\nIn this role, you will own key technical initiatives from architecture through production delivery, uphold high code quality standards, and continuously improve system performance and developer velocity.`,
    responsibilities: [
      `Design, develop, and maintain production features using ${skillsList.slice(0, 3).join(', ')}.`,
      'Collaborate with product managers and designers to translate requirements into clean technical specifications.',
      'Write modular, well-tested code and participate constructively in peer code reviews.',
      'Optimize application performance, reliability, observability, and security.',
      'Mentor junior teammates and contribute to engineering best practices.',
    ],
    requirements: [
      `Proven hands-on experience aligned with ${experienceLevel}-level software delivery.`,
      `Strong proficiency in ${skillsList.join(', ')}.`,
      'Solid understanding of system architecture, API design, and automated testing.',
      'Excellent written and verbal communication skills in a collaborative environment.',
      'Passion for continuous learning and solving real-world user problems.',
    ],
    suggestedSkills: skillsList,
    provider: 'smart-heuristic-fallback',
  };
};

const generateInterviewQuestions = async ({ job, candidateSkills = [], round = 'Technical' }) => {
  const skills = job?.skillsRequired?.length ? job.skillsRequired : candidateSkills;
  try {
    const llmResult = await callExternalLLM(
      `Generate 8 tailored interview questions for "${job?.title || 'Software Engineer'}" (${round} round).
Required skills: ${skills.join(', ')}.
Candidate skills: ${candidateSkills.join(', ')}.

Return JSON with key "questions": array of objects { question, category: "Technical"|"System Design"|"Behavioral"|"Role-Specific", difficulty: "Easy"|"Medium"|"Hard", whatToLookFor: string }.`
    );
    if (llmResult && Array.isArray(llmResult.questions)) {
      return { ...llmResult, provider: 'ai-llm', disclaimer: AI_DISCLAIMER };
    }
  } catch (err) {
    console.warn('AI generateInterviewQuestions fallback active:', err.message);
  }

  const primarySkill = skills[0] || 'your primary framework';
  const secondarySkill = skills[1] || 'backend APIs';

  const questions = [
    {
      question: `Walk us through a production project where you used ${primarySkill}. What architectural trade-offs did you make?`,
      category: 'Technical',
      difficulty: 'Medium',
      whatToLookFor: 'Clear explanation of component boundaries, state/data flow, and real trade-offs.',
    },
    {
      question: `How do you debug and profile performance bottlenecks in ${secondarySkill}?`,
      category: 'Technical',
      difficulty: 'Medium',
      whatToLookFor: 'Systematic diagnostics, metrics/logging, caching, or query optimization.',
    },
    {
      question: `Design a scalable notification and job-matching pipeline for "${job?.title || 'a high-traffic SaaS platform'}".`,
      category: 'System Design',
      difficulty: 'Hard',
      whatToLookFor: 'Queues, idempotency, database indexing, rate limiting, and failure recovery.',
    },
    {
      question: 'Tell me about a time you disagreed with a technical decision on your team. How did you resolve it?',
      category: 'Behavioral',
      difficulty: 'Medium',
      whatToLookFor: 'Data-driven communication, empathy, and focus on user/business outcomes.',
    },
    {
      question: `How do you enforce security, input validation, and error handling across ${primarySkill} and ${secondarySkill}?`,
      category: 'Role-Specific',
      difficulty: 'Medium',
      whatToLookFor: 'Auth/RBAC checks, schema validation, sanitization, and safe error responses.',
    },
    {
      question: 'Describe a critical production bug you resolved under time pressure. What preventative steps followed?',
      category: 'Behavioral',
      difficulty: 'Easy',
      whatToLookFor: 'Ownership, root-cause analysis, and post-mortem action items.',
    },
  ];

  return {
    questions,
    provider: 'smart-heuristic-fallback',
    disclaimer: AI_DISCLAIMER,
  };
};

module.exports = {
  AI_DISCLAIMER,
  extractSkillsFromText,
  analyzeResume,
  matchResumeToJob,
  analyzeSkillGap,
  recommendJobs,
  generateJobDescription,
  generateInterviewQuestions,
};
