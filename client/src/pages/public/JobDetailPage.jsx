import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Clock, Briefcase, Building2, Bookmark, BookmarkCheck,
  ChevronLeft, Users, ExternalLink, Sparkles, Flag, HelpCircle
} from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const StatusBadge = ({ status }) => {
  const colors = {
    Applied: 'bg-blue-100 text-blue-700',
    'Under Review': 'bg-yellow-100 text-yellow-700',
    Shortlisted: 'bg-purple-100 text-purple-700',
    'Interview Scheduled': 'bg-indigo-100 text-indigo-700',
    Selected: 'bg-green-100 text-green-700',
    Rejected: 'bg-red-100 text-red-700',
    Withdrawn: 'bg-slate-100 text-slate-600',
  };
  return (
    <span className={`text-sm font-medium px-3 py-1 rounded-full ${colors[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
};

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');

  // AI Match & Interview Prep
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepQuestions, setPrepQuestions] = useState(null);

  // Report modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or misleading job');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const res = await api.get(`/jobs/${id}`);
        setData(res.data.data);
      } catch {
        toast.error('Job not found');
        navigate('/jobs');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  useEffect(() => {
    if (user?.role === 'jobseeker') {
      api.get('/jobseeker/resumes').then((r) => {
        const rList = r.data?.data?.resumes || [];
        setResumes(rList);
        const primary = rList.find((item) => item.isPrimary);
        if (primary) setSelectedResume(primary._id);
      }).catch(() => {});
    }
  }, [user]);

  const handleToggleSave = async () => {
    if (!user) { toast.error('Please log in to save jobs'); return; }
    try {
      await api.post(`/jobseeker/saved-jobs/${id}`);
      setData((prev) => ({ ...prev, isSaved: !prev.isSaved }));
      toast.success(data.isSaved ? 'Removed from saved' : 'Job saved!');
    } catch { toast.error('Failed to update'); }
  };

  const handleApply = async () => {
    if (!user) { navigate('/login'); return; }
    setApplying(true);
    try {
      const res = await api.post(`/applications/apply/${id}`, {
        coverLetter,
        resumeId: selectedResume || undefined,
      });
      toast.success('Application submitted successfully!');
      setShowApplyModal(false);
      setData((prev) => ({
        ...prev,
        hasApplied: true,
        userApplication: res.data?.data?.application || prev.userApplication,
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  const handleCheckAiMatch = async () => {
    if (!user) { navigate('/login'); return; }
    setMatchLoading(true);
    try {
      const res = await api.post('/ai/match-job', {
        jobId: id,
        resumeId: selectedResume || undefined,
      });
      setMatchResult(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI match check failed');
    } finally {
      setMatchLoading(false);
    }
  };

  const handleGeneratePrep = async () => {
    if (!user) { navigate('/login'); return; }
    setPrepLoading(true);
    try {
      const res = await api.post('/ai/interview-questions', { jobId: id, round: 'Technical' });
      setPrepQuestions(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate interview questions');
    } finally {
      setPrepLoading(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setReporting(true);
    try {
      await api.post('/jobs/report', {
        targetType: 'job',
        targetId: id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success('Report submitted to moderation team');
      setShowReportModal(false);
      setReportDetails('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setReporting(false);
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-slate-200 rounded w-2/3" />
        <div className="h-5 bg-slate-200 rounded w-1/2" />
        <div className="h-40 bg-slate-200 rounded" />
      </div>
    </div>
  );

  if (!data) return null;
  const { job, hasApplied, isSaved, userApplication } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-blue-600 mb-5">
        <ChevronLeft className="w-4 h-4" /> Back to Jobs
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-5">
          {/* Header */}
          <div className="bg-white rounded-xl border border-slate-100 p-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {job.company?.logo?.url ? (
                  <img src={job.company.logo.url} alt="" className="w-full h-full object-contain p-1" />
                ) : (
                  <Building2 className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">{job.title}</h1>
                    <Link to={`/companies/${job.company?._id}`} className="text-blue-600 hover:underline font-medium">
                      {job.company?.name}
                    </Link>
                  </div>
                  {job.featured && (
                    <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                      Featured
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 mt-3 text-sm text-slate-600">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {job.location}</span>
                  <span className="flex items-center gap-1 capitalize"><Briefcase className="w-4 h-4" /> {job.employmentType}</span>
                  <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {job.openings} opening{job.openings > 1 ? 's' : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-md capitalize">{job.workMode}</span>
                  <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-md capitalize">{job.experienceLevel} level</span>
                  {job.minExperienceYears !== undefined && (
                    <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-md">
                      {job.minExperienceYears}–{job.maxExperienceYears} yrs exp
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(job.salaryMin > 0 || job.salaryMax > 0) && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg">
                <span className="text-green-700 font-semibold">
                  💰 {job.salaryCurrency} {job.salaryMin?.toLocaleString()} – {job.salaryMax?.toLocaleString()} / year
                </span>
              </div>
            )}

            {hasApplied && userApplication && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg flex items-center justify-between flex-wrap gap-2">
                <span className="text-sm text-blue-700 font-medium">You applied for this job</span>
                <StatusBadge status={userApplication.status} />
              </div>
            )}
          </div>

          {/* AI Match Result */}
          {matchResult && (
            <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" /> AI Compatibility Analysis
                </span>
                <span className={`text-lg font-extrabold px-3 py-0.5 rounded-full ${
                  matchResult.matchScore >= 70 ? 'bg-green-100 text-green-700' :
                  matchResult.matchScore >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                }`}>
                  {matchResult.matchScore}% Match
                </span>
              </div>
              <p className="text-sm text-slate-700">{matchResult.explanation}</p>
              {matchResult.matchedSkills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-green-700 mb-1">Matched Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.matchedSkills.map((s) => (
                      <span key={s} className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-md">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              {matchResult.missingSkills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-amber-700 mb-1">Skills to Strengthen</p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.missingSkills.map((s) => (
                      <span key={s} className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="bg-white rounded-xl border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Job Description</h2>
            <p className="text-slate-700 whitespace-pre-wrap leading-relaxed text-sm">{job.description}</p>
          </div>

          {job.responsibilities?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-3">Responsibilities</h2>
              <ul className="space-y-2">
                {job.responsibilities.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="text-blue-500 mt-1">•</span> {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-3">Requirements</h2>
              <ul className="space-y-2">
                {job.requirements.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="text-green-500 mt-1">✓</span> {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.skillsRequired?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-3">Required Skills</h2>
              <div className="flex flex-wrap gap-2">
                {job.skillsRequired.map((s) => (
                  <span key={s} className="bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* AI Interview Prep Questions */}
          {prepQuestions?.questions?.length > 0 && (
            <div className="bg-white rounded-xl border border-purple-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-purple-600" /> AI Interview Prep Questions
              </h2>
              <div className="space-y-3">
                {prepQuestions.questions.map((q, idx) => (
                  <div key={idx} className="p-3 bg-purple-50/60 rounded-lg border border-purple-100">
                    <p className="text-sm font-semibold text-slate-900">{idx + 1}. {q.question}</p>
                    {q.focusArea && <p className="text-xs text-purple-700 mt-1">Focus: {q.focusArea}</p>}
                    {q.tip && <p className="text-xs text-slate-600 mt-1">💡 {q.tip}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Apply Card */}
          <div className="bg-white rounded-xl border border-slate-100 p-5 sticky top-20">
            <div className="space-y-2.5">
              {hasApplied ? (
                <div className="text-center py-2 space-y-2">
                  <p className="text-green-600 font-semibold">✓ Applied</p>
                  <StatusBadge status={userApplication?.status} />
                </div>
              ) : (
                <button
                  onClick={() => (user?.role === 'jobseeker' ? setShowApplyModal(true) : navigate('/login'))}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  {user ? 'Apply Now' : 'Sign in to Apply'}
                </button>
              )}

              {user?.role === 'jobseeker' && (
                <>
                  <button
                    onClick={handleToggleSave}
                    className="w-full border border-slate-200 hover:border-blue-300 text-slate-700 font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    {isSaved ? <><BookmarkCheck className="w-4 h-4 text-blue-600" /> Saved</> : <><Bookmark className="w-4 h-4" /> Save Job</>}
                  </button>
                  <button
                    onClick={handleCheckAiMatch}
                    disabled={matchLoading}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4" />
                    {matchLoading ? 'Analyzing...' : 'Check AI Match Score'}
                  </button>
                  <button
                    onClick={handleGeneratePrep}
                    disabled={prepLoading}
                    className="w-full bg-purple-50 hover:bg-purple-100 text-purple-700 font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-60"
                  >
                    <HelpCircle className="w-4 h-4" />
                    {prepLoading ? 'Generating...' : 'AI Interview Prep'}
                  </button>
                </>
              )}

              {user && (
                <button
                  onClick={() => setShowReportModal(true)}
                  className="w-full text-xs text-slate-400 hover:text-red-600 py-1.5 flex items-center justify-center gap-1 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" /> Report this job
                </button>
              )}
            </div>

            {job.deadline && (
              <p className="text-xs text-slate-500 mt-3 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Deadline: {new Date(job.deadline).toLocaleDateString()}
              </p>
            )}
          </div>

          {/* Company Card */}
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h3 className="font-semibold text-slate-900 mb-3">About the Company</h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                {job.company?.logo?.url ? (
                  <img src={job.company.logo.url} alt="" className="w-full h-full object-contain p-1" />
                ) : <Building2 className="w-5 h-5 text-slate-400" />}
              </div>
              <div>
                <Link to={`/companies/${job.company?._id}`} className="font-medium text-slate-900 hover:text-blue-600">
                  {job.company?.name}
                </Link>
                {job.company?.verificationStatus === 'approved' && (
                  <span className="ml-1.5 text-xs text-blue-600 font-medium">✓ Verified</span>
                )}
              </div>
            </div>
            {job.company?.description && (
              <p className="text-xs text-slate-600 line-clamp-3">{job.company.description}</p>
            )}
            {job.company?.website && (
              <a href={job.company.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                Visit Website <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <Link to={`/companies/${job.company?._id}`} className="mt-3 block text-center text-sm text-blue-600 font-medium hover:underline">
              View All Jobs at {job.company?.name}
            </Link>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Apply for {job.title}</h2>
            <p className="text-sm text-slate-500 mb-5">at {job.company?.name}</p>

            {resumes.length > 0 && (
              <div className="mb-4">
                <label className="text-sm font-medium text-slate-700 mb-1 block">Select Resume</label>
                <select
                  value={selectedResume}
                  onChange={(e) => setSelectedResume(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No resume (apply with profile)</option>
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>{r.title}{r.isPrimary ? ' (Primary)' : ''}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="mb-5">
              <label className="text-sm font-medium text-slate-700 mb-1 block">Cover Letter (optional)</label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={5}
                placeholder="Tell the recruiter why you're a great fit..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowApplyModal(false)}
                className="flex-1 border border-slate-200 text-slate-700 font-medium py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={applying}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-60"
              >
                {applying ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmitReport} className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Report Job Posting</h2>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
              >
                <option>Spam or misleading job</option>
                <option>Scam or fraudulent activity</option>
                <option>Inappropriate or discriminatory content</option>
                <option>Incorrect salary or job details</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Details</label>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={3}
                placeholder="Provide additional context..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowReportModal(false)} className="flex-1 border border-slate-200 text-slate-700 py-2 rounded-xl text-sm font-medium">
                Cancel
              </button>
              <button type="submit" disabled={reporting} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-xl text-sm font-semibold disabled:opacity-60">
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
