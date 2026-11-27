import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronDown, ChevronUp, User, FileText, Eye } from 'lucide-react';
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

function ApplicationRow({ app, onStatusChange }) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(app.status);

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
            <p className="font-semibold text-slate-900 truncate">{app.applicant?.name}</p>
            <p className="text-xs text-slate-500 truncate">{app.applicant?.email}</p>
          </div>
        </div>

        <div className="hidden md:block text-sm text-slate-700 font-medium truncate max-w-xs">
          {app.job?.title || 'Job Removed'}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {app.aiMatchScore && (
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${app.aiMatchScore >= 70 ? 'bg-green-100 text-green-700' : app.aiMatchScore >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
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
          {app.coverLetter && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Cover Letter</p>
              <p className="text-sm text-slate-700 leading-relaxed">{app.coverLetter}</p>
            </div>
          )}

          {app.resumeUrl && (
            <a href={app.resumeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-purple-600 hover:underline">
              <FileText className="w-4 h-4" /> View Resume
            </a>
          )}

          {app.matchedSkills?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Matched Skills</p>
              <div className="flex flex-wrap gap-1">
                {app.matchedSkills.map(s => <span key={s} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">{s}</span>)}
              </div>
            </div>
          )}

          {/* Status Update */}
          {app.status !== 'Withdrawn' && (
            <div className="bg-slate-50 rounded-lg p-3 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Update Status</p>
              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  value={selectedStatus}
                  onChange={e => setSelectedStatus(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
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
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/applications/recruiter')
      .then(r => setApplications(r.data?.data?.applications || []))
      .catch(() => toast.error('Failed to load applications'))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = (id, newStatus) => {
    setApplications(prev => prev.map(a => a._id === id ? { ...a, status: newStatus } : a));
  };

  const filtered = applications.filter(a => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchSearch = !search || a.applicant?.name?.toLowerCase().includes(search.toLowerCase()) || a.job?.title?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
        <p className="text-slate-500 text-sm mt-1">{applications.length} total applications</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name or job..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', ...STATUSES].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${statusFilter === s ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-300'}`}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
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
          {filtered.map(app => (
            <ApplicationRow key={app._id} app={app} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}
