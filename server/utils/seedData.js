require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const JobSeekerProfile = require('../models/JobSeekerProfile');
const RecruiterProfile = require('../models/RecruiterProfile');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Resume = require('../models/Resume');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const ActivityLog = require('../models/ActivityLog');

const seedDatabase = async () => {
  if (!process.env.MONGO_URI) {
    console.error('❌ Please configure MONGO_URI in server/.env before running the seed script.');
    process.exit(1);
  }

  await connectDB();

  console.log('🧹 Clearing existing SmartHire demo data...');
  await Promise.all([
    User.deleteMany({}),
    JobSeekerProfile.deleteMany({}),
    RecruiterProfile.deleteMany({}),
    Company.deleteMany({}),
    Job.deleteMany({}),
    Resume.deleteMany({}),
    Application.deleteMany({}),
    Interview.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  console.log('👤 Creating demo accounts (Admin, Recruiters, Job Seekers)...');
  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@smarthire.io',
    password: 'Password@123',
    role: 'admin',
    isEmailVerified: true,
    phone: '+1 (555) 100-0001',
  });

  const recruiter1 = await User.create({
    name: 'Sophia Chen',
    email: 'recruiter@smarthire.io',
    password: 'Password@123',
    role: 'recruiter',
    isEmailVerified: true,
    phone: '+1 (555) 200-0002',
  });

  const recruiter2 = await User.create({
    name: 'Marcus Vance',
    email: 'marcus@cloudpulse.io',
    password: 'Password@123',
    role: 'recruiter',
    isEmailVerified: true,
    phone: '+1 (555) 200-0003',
  });

  const seeker1 = await User.create({
    name: 'Riya Sharma',
    email: 'seeker@smarthire.io',
    password: 'Password@123',
    role: 'jobseeker',
    isEmailVerified: true,
    phone: '+1 (555) 300-0004',
  });

  const seeker2 = await User.create({
    name: 'Daniel Brooks',
    email: 'daniel@smarthire.io',
    password: 'Password@123',
    role: 'jobseeker',
    isEmailVerified: true,
    phone: '+1 (555) 300-0005',
  });

  console.log('🏢 Creating companies...');
  const company1 = await Company.create({
    owner: recruiter1._id,
    name: 'NovaTech AI',
    industry: 'Artificial Intelligence & SaaS',
    companySize: '201-500',
    foundedYear: 2020,
    website: 'https://novatech-ai.example.com',
    location: 'San Francisco, CA (Hybrid)',
    description:
      'NovaTech AI builds enterprise workflow intelligence tools powered by modern web engineering and applied machine learning.',
    benefits: ['Remote-Friendly', 'Health & Dental', 'Learning Budget', 'Equity Options', 'Flexible Hours'],
    verificationStatus: 'approved',
    featured: true,
  });

  const company2 = await Company.create({
    owner: recruiter2._id,
    name: 'CloudPulse Systems',
    industry: 'Cloud Infrastructure & DevOps',
    companySize: '51-200',
    foundedYear: 2021,
    website: 'https://cloudpulse.example.com',
    location: 'Austin, TX (Remote)',
    description:
      'CloudPulse Systems delivers real-time observability, Kubernetes automation, and high-throughput API gateways for scale-ups.',
    benefits: ['100% Remote', 'Home Office Stipend', '401k Match', 'Unlimited PTO'],
    verificationStatus: 'approved',
    featured: true,
  });

  const company3 = await Company.create({
    owner: recruiter2._id,
    name: 'FinBridge Labs',
    industry: 'FinTech',
    companySize: '11-50',
    foundedYear: 2023,
    website: 'https://finbridge.example.com',
    location: 'New York, NY',
    description:
      'FinBridge Labs is building next-generation payment orchestration APIs for modern B2B marketplaces.',
    benefits: ['Competitive Salary', 'Annual Bonus', 'Wellness Stipend'],
    verificationStatus: 'pending',
    featured: false,
  });

  await RecruiterProfile.create([
    {
      user: recruiter1._id,
      company: company1._id,
      designation: 'Head of Engineering Talent',
      department: 'People & Engineering',
      isVerifiedRecruiter: true,
    },
    {
      user: recruiter2._id,
      company: company2._id,
      designation: 'Senior Technical Recruiter',
      department: 'Talent Acquisition',
      isVerifiedRecruiter: true,
    },
  ]);

  console.log('📄 Creating seeker profiles & resumes...');
  const resume1 = await Resume.create({
    user: seeker1._id,
    title: 'Riya Sharma - Full Stack MERN Resume',
    type: 'builder',
    isPrimary: true,
    extractedSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Tailwind CSS', 'JWT', 'Docker'],
    parsedText:
      'Riya Sharma Full Stack MERN Developer with 3+ years building React, Node.js, Express, MongoDB, Tailwind CSS, and REST API applications. Reduced API response latency by 42% and deployed containerized services on AWS.',
    structuredData: {
      fullName: 'Riya Sharma',
      email: 'seeker@smarthire.io',
      phone: '+1 (555) 300-0004',
      location: 'Bengaluru / Remote',
      summary:
        'Full Stack MERN Engineer passionate about scalable React frontends, resilient Express/MongoDB APIs, and applied AI workflows.',
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Tailwind CSS', 'JWT', 'Docker', 'Git'],
      education: [
        {
          institution: 'National Institute of Technology',
          degree: 'B.Tech in Computer Science',
          year: '2022',
        },
      ],
      experience: [
        {
          title: 'Software Engineer (MERN)',
          company: 'PixelCraft Digital',
          duration: '2022 - Present',
          description: 'Built SaaS analytics dashboards in React + Tailwind CSS and scaled MongoDB aggregations for 50k+ monthly users.',
        },
      ],
      projects: [
        {
          name: 'SmartHire Career Copilot',
          tech: 'React, Node.js, MongoDB, Socket.IO',
          description: 'Real-time job matching & resume scoring engine.',
        },
      ],
    },
  });

  const resume2 = await Resume.create({
    user: seeker2._id,
    title: 'Daniel Brooks - Backend & Cloud Resume',
    type: 'builder',
    isPrimary: true,
    extractedSkills: ['Node.js', 'Python', 'MongoDB', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS'],
    parsedText:
      'Daniel Brooks Backend and Cloud Engineer with 4 years of experience in Node.js, Python, Docker, Kubernetes, AWS, and PostgreSQL microservices.',
    structuredData: {
      fullName: 'Daniel Brooks',
      email: 'daniel@smarthire.io',
      location: 'Austin, TX',
      summary: 'Backend & DevOps specialist focused on resilient APIs and distributed infrastructure.',
      skills: ['Node.js', 'Python', 'MongoDB', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS'],
    },
  });

  await JobSeekerProfile.create([
    {
      user: seeker1._id,
      headline: 'Full Stack MERN Developer | React, Node.js, MongoDB & AI Apps',
      bio: 'Passionate full-stack engineer specializing in modern React interfaces, Node.js microservices, and intelligent SaaS products.',
      location: 'San Francisco, CA / Remote',
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Tailwind CSS', 'REST API', 'Docker'],
      experienceYears: 3,
      preferredWorkMode: 'remote',
      primaryResume: resume1._id,
      education: [
        {
          institution: 'National Institute of Technology',
          degree: 'B.Tech',
          fieldOfStudy: 'Computer Science',
          startYear: 2018,
          endYear: 2022,
          grade: '8.9 CGPA',
        },
      ],
      experience: [
        {
          title: 'Full Stack Developer',
          company: 'PixelCraft Digital',
          location: 'Remote',
          startDate: '2022-07',
          current: true,
          description: 'Architected React + Node.js portals, JWT auth flows, and MongoDB Atlas pipelines.',
        },
      ],
      githubUrl: 'https://github.com/riyasharma-dev',
      linkedinUrl: 'https://linkedin.com/in/riyasharma-dev',
    },
    {
      user: seeker2._id,
      headline: 'Backend & Cloud Infrastructure Engineer',
      bio: '4 years designing distributed Node.js and Python backends on AWS and Kubernetes.',
      location: 'Austin, TX',
      skills: ['Node.js', 'Python', 'Docker', 'Kubernetes', 'AWS', 'MongoDB', 'PostgreSQL'],
      experienceYears: 4,
      preferredWorkMode: 'hybrid',
      primaryResume: resume2._id,
    },
  ]);

  console.log('💼 Creating job postings...');
  const jobs = await Job.create([
    {
      recruiter: recruiter1._id,
      company: company1._id,
      title: 'Senior Full Stack MERN Engineer',
      description:
        'Join NovaTech AI to build our flagship AI recruitment and talent analytics suite. You will craft responsive React + Tailwind interfaces and high-throughput Express/MongoDB services.',
      responsibilities: [
        'Lead end-to-end delivery of customer-facing MERN features.',
        'Optimize MongoDB Atlas indexing and aggregation pipelines.',
        'Integrate LLM-powered APIs with graceful fallbacks and observability.',
      ],
      requirements: [
        '3+ years of production experience with React, Node.js, Express, and MongoDB.',
        'Strong grasp of TypeScript, JWT authentication, and REST APIs.',
        'Experience with Docker and CI/CD pipelines.',
      ],
      skillsRequired: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'TypeScript', 'Docker'],
      category: 'Software Engineering',
      employmentType: 'full-time',
      workMode: 'remote',
      location: 'San Francisco, CA (Remote)',
      experienceLevel: 'senior',
      minExperienceYears: 3,
      maxExperienceYears: 7,
      salaryMin: 130000,
      salaryMax: 165000,
      featured: true,
      viewsCount: 248,
      applicationsCount: 1,
    },
    {
      recruiter: recruiter1._id,
      company: company1._id,
      title: 'Frontend React & UI Engineer',
      description:
        'Design and implement accessible, data-rich SaaS dashboards with React 18, Tailwind CSS, and Recharts.',
      responsibilities: [
        'Build reusable design-system components and smooth micro-interactions.',
        'Partner with UX designers to turn Figma specs into pixel-accurate UI.',
      ],
      requirements: [
        '2+ years of React.js and Tailwind CSS experience.',
        'Familiarity with state management, React Hook Form, and REST integrations.',
      ],
      skillsRequired: ['React', 'JavaScript', 'Tailwind CSS', 'HTML', 'CSS', 'Figma', 'REST API'],
      category: 'Frontend Development',
      employmentType: 'full-time',
      workMode: 'hybrid',
      location: 'San Francisco, CA',
      experienceLevel: 'mid',
      minExperienceYears: 2,
      maxExperienceYears: 5,
      salaryMin: 105000,
      salaryMax: 135000,
      featured: true,
      viewsCount: 190,
      applicationsCount: 1,
    },
    {
      recruiter: recruiter1._id,
      company: company1._id,
      title: 'Applied AI / NLP Engineer',
      description:
        'Work on semantic resume parsing, candidate-job matching embeddings, and explainable AI scoring models.',
      responsibilities: [
        'Develop Python and Node.js inference services for text extraction and ranking.',
        'Evaluate model precision, recall, and fairness metrics.',
      ],
      requirements: [
        'Strong experience with Python, NLP, LLMs, and REST APIs.',
        'Background in MongoDB or vector search.',
      ],
      skillsRequired: ['Python', 'NLP', 'LLM', 'Machine Learning', 'FastAPI', 'MongoDB'],
      category: 'AI & Data Science',
      employmentType: 'full-time',
      workMode: 'remote',
      location: 'Remote (US / Global)',
      experienceLevel: 'mid',
      minExperienceYears: 2,
      maxExperienceYears: 6,
      salaryMin: 140000,
      salaryMax: 180000,
      featured: true,
      viewsCount: 312,
      applicationsCount: 0,
    },
    {
      recruiter: recruiter2._id,
      company: company2._id,
      title: 'Backend Node.js & Cloud Engineer',
      description:
        'Scale real-time telemetry ingestion APIs and distributed job queues at CloudPulse Systems.',
      responsibilities: [
        'Architect low-latency Node.js and Express microservices.',
        'Containerize services with Docker and orchestrate on Kubernetes.',
      ],
      requirements: [
        '3+ years with Node.js, MongoDB/PostgreSQL, Redis, and AWS.',
      ],
      skillsRequired: ['Node.js', 'Express', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS'],
      category: 'Backend & Cloud',
      employmentType: 'full-time',
      workMode: 'remote',
      location: 'Austin, TX (Remote)',
      experienceLevel: 'mid',
      minExperienceYears: 3,
      maxExperienceYears: 6,
      salaryMin: 120000,
      salaryMax: 155000,
      featured: true,
      viewsCount: 164,
      applicationsCount: 1,
    },
    {
      recruiter: recruiter2._id,
      company: company2._id,
      title: 'DevOps & Site Reliability Intern',
      description:
        'Hands-on 6-month internship automating CI/CD workflows, monitoring dashboards, and cloud infrastructure.',
      responsibilities: [
        'Assist with GitHub Actions pipelines and Terraform modules.',
        'Monitor service health and build automated alerts.',
      ],
      requirements: [
        'Solid Linux fundamentals, Git, and interest in Docker/AWS.',
      ],
      skillsRequired: ['Linux', 'Git', 'Docker', 'CI/CD', 'AWS'],
      category: 'DevOps & SRE',
      employmentType: 'internship',
      workMode: 'hybrid',
      location: 'Austin, TX',
      experienceLevel: 'entry',
      minExperienceYears: 0,
      maxExperienceYears: 1,
      salaryMin: 35000,
      salaryMax: 50000,
      featured: false,
      viewsCount: 95,
      applicationsCount: 0,
    },
    {
      recruiter: recruiter1._id,
      company: company1._id,
      title: 'Product Designer (SaaS UI/UX)',
      description:
        'Shape intuitive workflows for recruiters and job seekers across desktop and mobile experiences.',
      responsibilities: [
        'Create wireframes, prototypes, and scalable design tokens in Figma.',
        'Conduct usability testing with real hiring teams.',
      ],
      requirements: [
        '2+ years designing B2B SaaS products in Figma.',
      ],
      skillsRequired: ['Figma', 'UI/UX', 'CSS', 'Agile'],
      category: 'Product & Design',
      employmentType: 'full-time',
      workMode: 'remote',
      location: 'Remote',
      experienceLevel: 'mid',
      minExperienceYears: 2,
      maxExperienceYears: 5,
      salaryMin: 95000,
      salaryMax: 125000,
      featured: false,
      viewsCount: 120,
      applicationsCount: 0,
    },
  ]);

  console.log('📨 Creating applications, interviews, reviews & notifications...');
  const app1 = await Application.create({
    job: jobs[0]._id,
    applicant: seeker1._id,
    recruiter: recruiter1._id,
    company: company1._id,
    resume: resume1._id,
    coverLetter: 'Excited to bring 3+ years of MERN stack architecture experience to NovaTech AI.',
    status: 'Interview Scheduled',
    aiMatchScore: 92,
    aiMatchExplanation: 'Matched 7 of 7 core required skills (100% skill coverage) and 3+ years experience.',
    matchedSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'TypeScript', 'Docker'],
    missingSkills: [],
    recruiterNotes: 'Strong MERN portfolio and clear impact metrics.',
    statusHistory: [
      { status: 'Applied', changedBy: seeker1._id, note: 'Application submitted' },
      { status: 'Shortlisted', changedBy: recruiter1._id, note: 'Strong skill alignment' },
      { status: 'Interview Scheduled', changedBy: recruiter1._id, note: 'Technical Round 1 scheduled' },
    ],
  });

  await Application.create({
    job: jobs[1]._id,
    applicant: seeker1._id,
    recruiter: recruiter1._id,
    company: company1._id,
    resume: resume1._id,
    coverLetter: 'I love crafting clean Tailwind & React interfaces.',
    status: 'Shortlisted',
    aiMatchScore: 81,
    aiMatchExplanation: 'Strong React and Tailwind CSS experience; Figma collaboration noted.',
    matchedSkills: ['React', 'Tailwind CSS', 'REST API'],
    missingSkills: ['Figma'],
    statusHistory: [
      { status: 'Applied', changedBy: seeker1._id, note: 'Application submitted' },
      { status: 'Shortlisted', changedBy: recruiter1._id, note: 'Great frontend samples' },
    ],
  });

  await Application.create({
    job: jobs[3]._id,
    applicant: seeker2._id,
    recruiter: recruiter2._id,
    company: company2._id,
    resume: resume2._id,
    coverLetter: '4 years scaling Node.js and Kubernetes workloads on AWS.',
    status: 'Under Review',
    aiMatchScore: 88,
    aiMatchExplanation: 'Strong overlap in Node.js, MongoDB, Docker, Kubernetes, and AWS.',
    matchedSkills: ['Node.js', 'MongoDB', 'Docker', 'Kubernetes', 'AWS'],
    missingSkills: ['Express', 'Redis'],
    statusHistory: [
      { status: 'Applied', changedBy: seeker2._id, note: 'Application submitted' },
      { status: 'Under Review', changedBy: recruiter2._id, note: 'Reviewing system design background' },
    ],
  });

  await Interview.create({
    application: app1._id,
    job: jobs[0]._id,
    candidate: seeker1._id,
    recruiter: recruiter1._id,
    scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    durationMinutes: 45,
    mode: 'video',
    meetingLinkOrLocation: 'https://meet.google.com/smarthire-demo-round1',
    round: 'Technical Architecture Round',
    notes: 'Focus on React state architecture, MongoDB indexing, and API security.',
  });

  await Review.create({
    company: company1._id,
    author: seeker1._id,
    rating: 5,
    title: 'Transparent hiring and inspiring engineering culture',
    comment: 'Super smooth interview scheduling and realistic problem-solving discussions.',
    pros: 'Fast feedback, remote flexibility',
    cons: 'High bar for system design',
  });

  await Notification.create([
    {
      recipient: seeker1._id,
      sender: recruiter1._id,
      type: 'interview_scheduled',
      title: 'Interview Scheduled: Senior Full Stack MERN Engineer',
      message: 'NovaTech AI scheduled your Technical Architecture Round. Check your applications tab for meeting details.',
      link: '/jobseeker/applications',
    },
    {
      recipient: recruiter1._id,
      sender: seeker1._id,
      type: 'application_submitted',
      title: 'New application for Senior Full Stack MERN Engineer',
      message: 'Riya Sharma applied with a 92% AI compatibility score.',
      link: '/recruiter/applicants',
    },
    {
      recipient: admin._id,
      type: 'company_verification',
      title: 'Company Verification Pending: FinBridge Labs',
      message: 'FinBridge Labs is awaiting admin verification review.',
      link: '/admin/companies',
    },
  ]);

  await ActivityLog.create([
    {
      actor: admin._id,
      actorRole: 'admin',
      action: 'DATABASE_SEEDED',
      entityType: 'System',
      description: 'Initialized SmartHire platform with demo accounts, companies, jobs, and applications.',
    },
  ]);

  console.log('✅ Seed completed successfully!');
  console.log('\n📋 Demo Accounts (Password for all: Password@123):');
  console.log('   Job Seeker : seeker@smarthire.io');
  console.log('   Recruiter  : recruiter@smarthire.io');
  console.log('   Admin      : admin@smarthire.io\n');

  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
