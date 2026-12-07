import { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, User, FileText, Sparkles, Calendar, X } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const statusColors = {
  Applied: 'bg-blue-100 text-blue-700',
  'Under Review': 'bg-amber-100 text-amber-700',
  Shortlisted: 'bg-purple-100 text-purple-700',
  'Interview Scheduled': 'bg-indigo-100 text-indigo-700',
  Selected: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
  Withdrawn: 'bg-slate-100 text-slate-500',
};

const STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'];

function ApplicationRow({ app, onStatusChange, onOpenInterview, onViewCandidate }) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(app.status);

  useEffect(() => {
    setSelectedStatus(app.status);
  }, [app.status]);

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await api.patch(`/applications/${app._id}/status`, { status: selectedStatus, note });
      onStatusChange(app._id, selectedStatus);
      toast.success('Status updated');
      setExpanded(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 hover:border-purple-200 transition-all">
      <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
            {app.applicant?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onViewCandidate(app.applicant?._id)}
              className="font-semibold text-slate-900 hover:text-purple-600 truncate block text-left"
            >
              {app.applicant?.name}
            </button>
            <p className="text-xs text-slate-500 truncate">{app.applicant?.email}</p>
          </div>
        </div>

        <div className="hidden md:block text-sm text-slate-700 font-medium truncate max-w-xs">
          {app.job?.title || 'Job Removed'}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {app.aiMatchScore !== null && app.aiMatchScore !== undefined && (
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${
              app.aiMatchScore >= 70 ? 'bg-green-100 text-green-700' :
              app.aiMatchScore >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
            }`}>
              {app.aiMatchScore}% match
            </span>
          )}
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[app.status] || 'bg-slate-100 text-slate-600'}`}>
            {app.status}
          </span>
          <span className="text-xs text-slate-400">{new Date(app.createdAt).toLocaleDateString()}</span>
          <button onClick={() => setExpanded(!expanded)} className="p-1.5 rounded-lg hover:bg-slate-100">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-50 p-4 space-y-4">
          {app.aiMatchExplanation && (
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-indigo-800 mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Assessment
              </p>
              <p className="text-xs text-slate-700">{app.aiMatchExplanation}</p>
            </div>
          )}

          {app.coverLetter && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Cover Letter</p>
              <p className="text-sm text-slate-700 leading-relaxed">{app.coverLetter}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {(app.resumeUrl || app.resume?.fileUrl) && (
              <a href={app.resumeUrl || app.resume?.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-purple-600 hover:underline">
                <FileText className="w-4 h-4" /> View Resume
              </a>
            )}
            <button
              type="button"
              onClick={() => onViewCandidate(app.applicant?._id)}
              className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline"
            >
              <User className="w-4 h-4" /> Full Candidate Profile
            </button>
            <button
              type="button"
              onClick={() => onOpenInterview(app)}
              className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:underline ml-auto"
            >
              <Calendar className="w-4 h-4" /> Schedule Interview
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {app.matchedSkills?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Matched Skills</p>
                <div className="flex flex-wrap gap-1">
                  {app.matchedSkills.map((s) => <span key={s} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">{s}</span>)}
                </div>
              </div>
            )}
            {app.missingSkills?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Missing Skills</p>
                <div className="flex flex-wrap gap-1">
                  {app.missingSkills.map((s) => <span key={s} className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded">{s}</span>)}
                </div>
              </div>
            )}
          </div>

          {app.status !== 'Withdrawn' && (
            <div className="bg-slate-50 rounded-lg p-3 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Update Status</p>
              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional note to candidate"
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <button
                onClick={handleUpdate}
                disabled={updating || selectedStatus === app.status}
                className="bg-purple-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
              >
                {updating ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RecruiterApplications() {
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedJobId, setSelectedJobId] = useState('all');
  const [search, setSearch] = useState('');
  const [ranking, setRanking] = useState(false);

  // Schedule interview modal
  const [interviewApp, setInterviewApp] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: '',
    durationMinutes: 45,
    mode: 'video',
    meetingLinkOrLocation: '',
    round: 'Technical Round 1',
    notes: '',
  });
  const [scheduling, setScheduling] = useState(false);

  // Candidate profile modal
  const [candidateModal, setCandidateModal] = useState(null);

  const fetchApplications = () => {
    setLoading(true);
    api.get('/applications/recruiter', {
      params: {
        jobId: selectedJobId !== 'all' ? selectedJobId : undefined,
        sort: 'match_desc',
      },
    })
      .then((r) => setApplications(r.data?.data?.applications || []))
      .catch(() => toast.error('Failed to load applications'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/recruiter/jobs', { params: { limit: 50 } })
      .then((r) => setJobs(r.data?.data?.jobs || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [selectedJobId]);

  const handleStatusChange = (id, newStatus) => {
    setApplications((prev) => prev.map((a) => (a._id === id ? { ...a, status: newStatus } : a)));
  };

  const handleAiRank = async () => {
    if (selectedJobId === 'all') {
      toast.error('Please select a specific job first to AI-rank candidates');
      return;
    }
    setRanking(true);
    try {
      await api.post(`/ai/rank-candidates/${selectedJobId}`);
      toast.success('Candidates ranked by AI compatibility!');
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI ranking failed');
    } finally {
      setRanking(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewForm.scheduledAt || !interviewForm.meetingLinkOrLocation.trim()) {
      toast.error('Date/time and meeting link or location are required');
      return;
    }
    setScheduling(true);
    try {
      await api.post('/applications/interviews', {
        applicationId: interviewApp._id,
        ...interviewForm,
        durationMinutes: Number(interviewForm.durationMinutes),
      });
      toast.success('Interview scheduled and candidate notified!');
      handleStatusChange(interviewApp._id, 'Interview Scheduled');
      setInterviewApp(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule interview');
    } finally {
      setScheduling(false);
    }
  };

  const handleViewCandidate = async (candidateId) => {
    if (!candidateId) return;
    try {
      const res = await api.get(`/recruiter/candidates/${candidateId}`);
      setCandidateModal(res.data?.data);
    } catch {
      toast.error('Failed to load candidate profile');
    }
  };

  const filtered = applications.filter((a) => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchSearch = !search || a.applicant?.name?.toLowerCase().includes(search.toLowerCase()) || a.job?.title?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
          <p className="text-slate-500 text-sm mt-1">{applications.length} total applications</p>
        </div>
        {selectedJobId !== 'all' && (
          <button
            onClick={handleAiRank}
            disabled={ranking}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {ranking ? 'Ranking...' : 'AI Rank Candidates'}
          </button>
        )}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by candidate or job..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">All Jobs</option>
          {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${statusFilter === s ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-300'}`}
          >
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 bg-slate-200 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <User className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No applications found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => (
            <ApplicationRow
              key={app._id}
              app={app}
              onStatusChange={handleStatusChange}
              onOpenInterview={(a) => setInterviewApp(a)}
              onViewCandidate={handleViewCandidate}
            />
          ))}
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewApp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleScheduleInterview} className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Schedule Interview</h2>
                <p className="text-xs text-slate-500">{interviewApp.applicant?.name} · {interviewApp.job?.title}</p>
              </div>
              <button type="button" onClick={() => setInterviewApp(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Date & Time *</label>
              <input type="datetime-local" required value={interviewForm.scheduledAt}
                onChange={(e) => setInterviewForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 mb-1 block">Mode</label>
                <select value={interviewForm.mode} onChange={(e) => setInterviewForm((f) => ({ ...f, mode: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
                  <option value="video">Video Call</option>
                  <option value="phone">Phone</option>
                  <option value="onsite">Onsite</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 mb-1 block">Duration (min)</label>
                <input type="number" min={15} max={240} value={interviewForm.durationMinutes}
                  onChange={(e) => setInterviewForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Round Name</label>
              <input type="text" value={interviewForm.round}
                onChange={(e) => setInterviewForm((f) => ({ ...f, round: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Meeting Link or Address *</label>
              <input type="text" required placeholder="https://meet.google.com/..." value={interviewForm.meetingLinkOrLocation}
                onChange={(e) => setInterviewForm((f) => ({ ...f, meetingLinkOrLocation: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Notes</label>
              <textarea rows={2} value={interviewForm.notes}
                onChange={(e) => setInterviewForm((f) => ({ ...f, notes: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none" />
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => setInterviewApp(null)} className="flex-1 border border-slate-200 text-slate-700 py-2 rounded-xl text-sm font-medium">Cancel</button>
              <button type="submit" disabled={scheduling} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-xl text-sm font-semibold disabled:opacity-60">
                {scheduling ? 'Scheduling...' : 'Send Invite'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Candidate Profile Modal */}
      {candidateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{candidateModal.candidate?.name}</h2>
                <p className="text-xs text-slate-500">{candidateModal.candidate?.email} {candidateModal.candidate?.phone && `· ${candidateModal.candidate.phone}`}</p>
              </div>
              <button onClick={() => setCandidateModal(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {candidateModal.profile?.headline && <p className="text-sm font-medium text-purple-700">{candidateModal.profile.headline}</p>}
            {candidateModal.profile?.bio && <p className="text-sm text-slate-600">{candidateModal.profile.bio}</p>}
            {candidateModal.profile?.skills?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {candidateModal.profile.skills.map((s) => <span key={s} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{s}</span>)}
                </div>
              </div>
            )}
            {candidateModal.resumes?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Resumes</p>
                <div className="space-y-1.5">
                  {candidateModal.resumes.map((r) => (
                    <div key={r._id} className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg">
                      <span>{r.title}</span>
                      {r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">Open PDF</a>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
