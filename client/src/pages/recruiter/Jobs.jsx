import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, MoreVertical } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const statusColors = {
  active: 'bg-green-100 text-green-700',
  draft: 'bg-slate-100 text-slate-600',
  paused: 'bg-amber-100 text-amber-700',
  expired: 'bg-red-100 text-red-700',
  closed: 'bg-slate-100 text-slate-500',
};

export default function RecruiterJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const navigate = useNavigate();

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/recruiter/jobs', { params: { search: search || undefined, status: status !== 'all' ? status : undefined } });
      setJobs(data.data.jobs);
    } catch { toast.error('Failed to load jobs'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, [search, status]);

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this job posting?')) return;
    try {
      await api.delete(`/jobs/${id}`);
      setJobs(prev => prev.filter(j => j._id !== id));
      toast.success('Job removed');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Job Postings</h1>
          <p className="text-slate-500 text-sm mt-1">{jobs.length} job{jobs.length !== 1 ? 's' : ''}</p>
        </div>
        <Link
          to="/recruiter/jobs/post"
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" /> Post New Job
        </Link>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search jobs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="expired">Expired</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 bg-slate-200 rounded-xl" />)}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <p className="text-slate-500 mb-4">No jobs found</p>
          <Link to="/recruiter/jobs/post" className="inline-flex items-center gap-2 bg-purple-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-purple-700">
            <Plus className="w-4 h-4" /> Post Your First Job
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map(job => (
            <div key={job._id} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center justify-between gap-3 flex-wrap hover:border-purple-200 transition-all">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-slate-900">{job.title}</h3>
                  <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${statusColors[job.status] || 'bg-slate-100 text-slate-600'}`}>
                    {job.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
                  <span>{job.location} · {job.workMode} · {job.employmentType}</span>
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{job.viewsCount || 0} views</span>
                  <span>{job.applicationsCount || 0} applications</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Link
                  to={`/jobs/${job._id}`}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
                  title="View"
                >
                  <Eye className="w-4 h-4" />
                </Link>
                <Link
                  to={`/recruiter/jobs/${job._id}/edit`}
                  className="p-2 rounded-lg hover:bg-purple-50 text-slate-500 hover:text-purple-600 transition-colors"
                  title="Edit"
                >
                  <Edit className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => handleDelete(job._id)}
                  className="p-2 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
