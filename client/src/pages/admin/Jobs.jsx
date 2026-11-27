import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const statusColors = {
  active: 'bg-green-100 text-green-700',
  draft: 'bg-slate-100 text-slate-600',
  paused: 'bg-amber-100 text-amber-700',
  expired: 'bg-red-100 text-red-700',
  removed: 'bg-slate-200 text-slate-500',
  closed: 'bg-slate-100 text-slate-500',
};

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchJobs = () => {
    setLoading(true);
    api.get('/admin/jobs', {
      params: {
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      }
    })
      .then(r => { setJobs(r.data?.data?.jobs || []); setPagination(r.data?.data?.pagination); })
      .catch(() => toast.error('Failed to load jobs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchJobs(); }, [search, statusFilter]);

  const handleModerate = async (jobId, body) => {
    try {
      await api.patch(`/admin/jobs/${jobId}/moderate`, body);
      fetchJobs();
      toast.success('Job updated');
    } catch { toast.error('Failed to moderate job'); }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Moderation</h1>
        <p className="text-slate-500 text-sm mt-1">Review and moderate all job postings</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search jobs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="expired">Expired</option>
          <option value="removed">Removed</option>
        </select>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 bg-slate-200 rounded-lg" />)}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <p className="text-slate-500">No jobs found</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Job</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Apps</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Posted</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {jobs.map(job => (
                <tr key={job._id} className={`hover:bg-slate-50 ${job.isFlagged ? 'bg-red-50' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{job.title}</div>
                    <div className="text-xs text-slate-500">
                      {job.company?.name}
                      {job.recruiter && <span> · {job.recruiter.name}</span>}
                    </div>
                    {job.isFlagged && (
                      <span className="text-xs text-red-600 font-semibold">🚩 Flagged for review</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${statusColors[job.status] || 'bg-slate-100 text-slate-600'}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{job.applicationsCount || 0}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/jobs/${job._id}`}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                        title="View Job"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      {job.status !== 'active' && job.status !== 'removed' && (
                        <button
                          onClick={() => handleModerate(job._id, { status: 'active', isFlagged: false })}
                          className="text-xs text-green-600 border border-green-200 hover:bg-green-50 px-2 py-1 rounded-lg font-medium"
                        >
                          Approve
                        </button>
                      )}
                      {job.isFlagged && (
                        <button
                          onClick={() => handleModerate(job._id, { isFlagged: false })}
                          className="text-xs text-blue-600 border border-blue-200 hover:bg-blue-50 px-2 py-1 rounded-lg font-medium"
                        >
                          Clear Flag
                        </button>
                      )}
                      {job.status !== 'removed' && (
                        <button
                          onClick={() => handleModerate(job._id, { status: 'removed' })}
                          className="text-xs text-red-600 border border-red-200 hover:bg-red-50 px-2 py-1 rounded-lg font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <p className="text-sm text-slate-500 text-center">
          Showing {jobs.length} of {pagination.total} jobs
        </p>
      )}
    </div>
  );
}
