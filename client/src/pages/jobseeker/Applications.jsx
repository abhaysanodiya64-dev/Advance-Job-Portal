import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Building2, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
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

function ApplicationCard({ app, onWithdraw }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-slate-100 hover:border-slate-200 transition-all">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {app.company?.logo?.url ? (
                <img src={app.company.logo.url} alt="" className="w-full h-full object-contain p-1" />
              ) : <Building2 className="w-5 h-5 text-slate-400" />}
            </div>
            <div className="min-w-0">
              <Link to={`/jobs/${app.job?._id}`} className="font-semibold text-slate-900 hover:text-blue-600 block truncate">
                {app.job?.title || 'Job no longer available'}
              </Link>
              <p className="text-sm text-slate-500">{app.company?.name}</p>
              <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-slate-500">
                {app.job?.location && <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{app.job.location}</span>}
                {app.job?.workMode && <span className="capitalize">{app.job.workMode}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[app.status] || 'bg-slate-100 text-slate-600'}`}>
              {app.status}
            </span>
            <span className="text-xs text-slate-400">{new Date(app.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-50">
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1"
          >
            {expanded ? <><ChevronUp className="w-3.5 h-3.5" />Hide details</> : <><ChevronDown className="w-3.5 h-3.5" />View details</>}
          </button>
          {app.status !== 'Withdrawn' && app.status !== 'Rejected' && app.status !== 'Selected' && (
            <button
              onClick={() => onWithdraw(app._id)}
              className="text-xs text-red-500 hover:text-red-700 ml-auto"
            >
              Withdraw
            </button>
          )}
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-slate-50 space-y-3">
            {app.coverLetter && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Cover Letter</p>
                <p className="text-sm text-slate-700 leading-relaxed">{app.coverLetter}</p>
              </div>
            )}
            {app.aiMatchScore && (
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">AI Match Score</span>
                    <span className={`font-bold ${app.aiMatchScore >= 70 ? 'text-green-600' : app.aiMatchScore >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                      {app.aiMatchScore}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full">
                    <div
                      className={`h-full rounded-full ${app.aiMatchScore >= 70 ? 'bg-green-500' : app.aiMatchScore >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${app.aiMatchScore}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
            {app.statusHistory?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">Status History</p>
                <div className="space-y-1">
                  {app.statusHistory.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />
                      <span>{h.status}</span>
                      <span className="text-slate-400">– {new Date(h.changedAt).toLocaleDateString()}</span>
                      {h.note && <span className="text-slate-500">({h.note})</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    api.get('/applications/my')
      .then(r => setApplications(r.data?.data?.applications || []))
      .catch(() => toast.error('Failed to load applications'))
      .finally(() => setLoading(false));
  }, []);

  const handleWithdraw = async (id) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;
    try {
      await api.patch(`/applications/${id}/withdraw`);
      setApplications(prev => prev.map(a => a._id === id ? { ...a, status: 'Withdrawn' } : a));
      toast.success('Application withdrawn');
    } catch { toast.error('Failed to withdraw'); }
  };

  const filtered = statusFilter === 'all' ? applications : applications.filter(a => a.status === statusFilter);
  const statuses = ['all', ...new Set(applications.map(a => a.status))];

  if (loading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-slate-500 text-sm mt-1">{applications.length} total applications</p>
        </div>
        <Link to="/jobs" className="text-sm text-blue-600 font-medium hover:underline">Browse More Jobs →</Link>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {statuses.map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
              statusFilter === s
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300'
            }`}
          >
            {s === 'all' ? 'All' : s}
            {s === 'all' ? ` (${applications.length})` : ` (${applications.filter(a => a.status === s).length})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-700">No applications yet</h3>
          <Link to="/jobs" className="mt-3 inline-block text-blue-600 font-medium hover:underline text-sm">Find your first job →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(app => (
            <ApplicationCard key={app._id} app={app} onWithdraw={handleWithdraw} />
          ))}
        </div>
      )}
    </div>
  );
}
