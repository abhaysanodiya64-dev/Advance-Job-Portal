import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, FileText, Target, HelpCircle, Briefcase } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function AiTools() {
  const [activeTab, setActiveTab] = useState('recommendations');

  // Recommendations
  const [recommendations, setRecommendations] = useState([]);
  const [recLoading, setRecLoading] = useState(true);

  // Resume Analyzer
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);

  // Skill Gap
  const [gapRole, setGapRole] = useState('Full Stack MERN Developer');
  const [gapLoading, setGapLoading] = useState(false);
  const [gapResult, setGapResult] = useState(null);

  // Interview Prep
  const [prepRole, setPrepRole] = useState('Software Engineer');
  const [prepSkills, setPrepSkills] = useState('React, Node.js, MongoDB');
  const [prepRound, setPrepRound] = useState('Technical');
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepResult, setPrepResult] = useState(null);

  useEffect(() => {
    api.get('/ai/recommendations')
      .then((r) => setRecommendations(r.data?.data?.recommendations || []))
      .catch(() => {})
      .finally(() => setRecLoading(false));
  }, []);

  const handleAnalyzeResume = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const res = await api.post('/ai/analyze-resume', {
        resumeText: resumeText || undefined,
        targetRole: targetRole || undefined,
      });
      setResumeAnalysis(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Provide resume text or upload a resume first');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSkillGap = async (e) => {
    e.preventDefault();
    setGapLoading(true);
    try {
      const res = await api.post('/ai/skill-gap', { targetRole: gapRole });
      setGapResult(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Skill gap analysis failed');
    } finally {
      setGapLoading(false);
    }
  };

  const handleInterviewPrep = async (e) => {
    e.preventDefault();
    setPrepLoading(true);
    try {
      const res = await api.post('/ai/interview-questions', {
        jobTitle: prepRole,
        customSkills: prepSkills.split(',').map((s) => s.trim()).filter(Boolean),
        round: prepRound,
      });
      setPrepResult(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate questions');
    } finally {
      setPrepLoading(false);
    }
  };

  const tabs = [
    { id: 'recommendations', label: 'AI Job Matches', icon: Briefcase },
    { id: 'resume', label: 'Resume Analyzer', icon: FileText },
    { id: 'skill-gap', label: 'Skill Gap', icon: Target },
    { id: 'interview', label: 'Interview Prep', icon: HelpCircle },
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" /> AI Career Copilot
        </h1>
        <p className="text-slate-500 text-sm mt-1">Smart job recommendations, resume scoring, skill-gap insights, and interview prep</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Recommendations */}
      {activeTab === 'recommendations' && (
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Personalized Job Recommendations</h2>
          {recLoading ? (
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 bg-slate-100 rounded-xl" />)}
            </div>
          ) : recommendations.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No active jobs to match right now. Update your profile skills or check back later.</p>
          ) : (
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <Link
                  key={rec.job._id}
                  to={`/jobs/${rec.job._id}`}
                  className="block border border-slate-100 hover:border-indigo-200 rounded-xl p-4 transition-all"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="font-semibold text-slate-900 hover:text-indigo-600">{rec.job.title}</h3>
                      <p className="text-sm text-slate-500">{rec.job.company?.name} · {rec.job.location} ({rec.job.workMode})</p>
                      {rec.reason && <p className="text-xs text-slate-600 mt-1">{rec.reason}</p>}
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      rec.matchScore >= 70 ? 'bg-green-100 text-green-700' :
                      rec.matchScore >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {rec.matchScore}% Match
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Resume Analyzer */}
      {activeTab === 'resume' && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 space-y-5">
          <form onSubmit={handleAnalyzeResume} className="space-y-4">
            <h2 className="font-bold text-slate-900">AI Resume Analyzer</h2>
            <p className="text-xs text-slate-500">Leave resume text blank to analyze your primary uploaded/built resume automatically.</p>
            <input
              type="text"
              placeholder="Target Role (e.g. Full Stack MERN Developer)"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <textarea
              rows={5}
              placeholder="Optional: paste resume text here..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl disabled:opacity-60"
            >
              {analyzing ? 'Analyzing...' : 'Analyze Resume'}
            </button>
          </form>

          {resumeAnalysis && (
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Overall Score</span>
                <span className="text-2xl font-extrabold text-indigo-600">{resumeAnalysis.overallScore}/100</span>
              </div>
              {resumeAnalysis.strengths?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-green-700 mb-1">Strengths</p>
                  <ul className="text-sm text-slate-700 space-y-1">{resumeAnalysis.strengths.map((s, i) => <li key={i}>✓ {s}</li>)}</ul>
                </div>
              )}
              {resumeAnalysis.weaknesses?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-amber-700 mb-1">Weaknesses</p>
                  <ul className="text-sm text-slate-700 space-y-1">{resumeAnalysis.weaknesses.map((w, i) => <li key={i}>• {w}</li>)}</ul>
                </div>
              )}
              {resumeAnalysis.suggestions?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">Suggestions</p>
                  <ul className="text-sm text-slate-700 space-y-1">{resumeAnalysis.suggestions.map((sg, i) => <li key={i}>→ {sg}</li>)}</ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Skill Gap */}
      {activeTab === 'skill-gap' && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 space-y-5">
          <form onSubmit={handleSkillGap} className="space-y-4">
            <h2 className="font-bold text-slate-900">Skill Gap Analyzer</h2>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Target Role (e.g. Senior React Developer)"
                value={gapRole}
                onChange={(e) => setGapRole(e.target.value)}
                className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button type="submit" disabled={gapLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl disabled:opacity-60">
                {gapLoading ? 'Checking...' : 'Analyze Gap'}
              </button>
            </div>
          </form>

          {gapResult && (
            <div className="border-t border-slate-100 pt-5 space-y-4">
              {gapResult.readinessScore !== undefined && (
                <p className="text-sm font-semibold text-slate-800">Role Readiness: <span className="text-indigo-600 font-bold">{gapResult.readinessScore}%</span></p>
              )}
              {gapResult.missingSkills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-amber-700 mb-1.5">Recommended Skills to Learn</p>
                  <div className="flex flex-wrap gap-2">
                    {gapResult.missingSkills.map((s) => <span key={s} className="text-xs bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full">{s}</span>)}
                  </div>
                </div>
              )}
              {gapResult.learningPath?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-indigo-700 mb-1.5">Suggested Learning Plan</p>
                  <ul className="text-sm text-slate-700 space-y-1.5">
                    {gapResult.learningPath.map((step, i) => <li key={i}>• {typeof step === 'string' ? step : `${step.skill}: ${step.action || step.resource}`}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Interview Prep */}
      {activeTab === 'interview' && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 space-y-5">
          <form onSubmit={handleInterviewPrep} className="space-y-4">
            <h2 className="font-bold text-slate-900">AI Interview Prep Generator</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Job Title"
                value={prepRole}
                onChange={(e) => setPrepRole(e.target.value)}
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                placeholder="Skills (comma-separated)"
                value={prepSkills}
                onChange={(e) => setPrepSkills(e.target.value)}
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select
                value={prepRound}
                onChange={(e) => setPrepRound(e.target.value)}
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option>Technical</option>
                <option>System Design</option>
                <option>Behavioral / HR</option>
              </select>
            </div>
            <button type="submit" disabled={prepLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl disabled:opacity-60">
              {prepLoading ? 'Generating...' : 'Generate Practice Questions'}
            </button>
          </form>

          {prepResult?.questions?.length > 0 && (
            <div className="border-t border-slate-100 pt-5 space-y-3">
              {prepResult.questions.map((q, idx) => (
                <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-sm font-semibold text-slate-900">{idx + 1}. {q.question}</p>
                  {q.focusArea && <p className="text-xs text-indigo-700 mt-1">Focus: {q.focusArea}</p>}
                  {q.tip && <p className="text-xs text-slate-600 mt-1">💡 {q.tip}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
