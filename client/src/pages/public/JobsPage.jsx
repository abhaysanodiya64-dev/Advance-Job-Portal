import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Filter, Briefcase, Building2, ChevronLeft, ChevronRight, Bookmark, BookmarkCheck, X } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const EMPLOYMENT_TYPES = ['all', 'full-time', 'part-time', 'contract', 'internship', 'freelance'];
const WORK_MODES = ['all', 'remote', 'hybrid', 'onsite'];
const EXP_LEVELS = ['all', 'entry', 'mid', 'senior', 'lead'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'salary_high', label: 'Salary: High to Low' },
  { value: 'salary_low', label: 'Salary: Low to High' },
  { value: 'popular', label: 'Most Popular' },
];

function JobCard({ job, onToggleSave }) {
  const { user } = useAuth();
  return (
    <div className="bg-white rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all p-5">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/jobs/${job._id}`} className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {job.company?.logo?.url ? (
              <img src={job.company.logo.url} alt="" className="w-full h-full object-contain p-1" />
            ) : (
              <Building2 className="w-5 h-5 text-slate-400" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 hover:text-blue-600 transition-colors line-clamp-2">{job.title}</h3>
            <p className="text-sm text-slate-500 truncate">{job.company?.name} · {job.location}</p>
          </div>
        </Link>
        {user?.role === 'jobseeker' && (
          <button
            onClick={() => onToggleSave(job._id, !job.isSaved)}
            className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors flex-shrink-0"
            title={job.isSaved ? 'Unsave' : 'Save'}
          >
            {job.isSaved
              ? <BookmarkCheck className="w-4 h-4 text-blue-600" />
              : <Bookmark className="w-4 h-4 text-slate-400" />}
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.featured && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Featured</span>}
        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md capitalize">{job.workMode}</span>
        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md capitalize">{job.employmentType}</span>
        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md capitalize">{job.experienceLevel}</span>
      </div>

      {job.skillsRequired?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {job.skillsRequired.slice(0, 4).map(s => (
            <span key={s} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-md">{s}</span>
          ))}
          {job.skillsRequired.length > 4 && (
            <span className="text-xs text-slate-400">+{job.skillsRequired.length - 4}</span>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        {job.salaryMin > 0 || job.salaryMax > 0 ? (
          <span className="text-sm font-semibold text-green-600">
            {job.salaryCurrency} {job.salaryMin?.toLocaleString()} – {job.salaryMax?.toLocaleString()}
          </span>
        ) : <span />}
        <Link
          to={`/jobs/${job._id}`}
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          View Details →
        </Link>
      </div>
    </div>
  );
}

export default function JobsPage() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const getFilters = () => ({
    search: params.get('search') || '',
    location: params.get('location') || '',
    category: params.get('category') || 'all',
    employmentType: params.get('employmentType') || 'all',
    workMode: params.get('workMode') || 'all',
    experienceLevel: params.get('experienceLevel') || 'all',
    sort: params.get('sort') || 'newest',
    page: parseInt(params.get('page') || '1', 10),
  });

  const filters = getFilters();

  const setFilter = (key, value) => {
    const p = new URLSearchParams(params);
    if (value && value !== 'all') p.set(key, value);
    else p.delete(key);
    if (key !== 'page') p.set('page', '1');
    setParams(p);
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/jobs', { params: { ...filters, page: filters.page } });
      setJobs(data.data.jobs);
      setPagination(data.data.pagination);
    } catch (err) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [params.toString()]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);
  useEffect(() => {
    api.get('/jobs/categories').then(r => setCategories(r.data?.data?.categories || [])).catch(() => {});
  }, []);

  const handleToggleSave = async (jobId, save) => {
    if (!user) { toast.error('Please log in to save jobs'); return; }
    try {
      await api.post(`/jobseeker/saved-jobs/${jobId}`);
      setJobs(prev => prev.map(j => j._id === jobId ? { ...j, isSaved: save } : j));
      toast.success(save ? 'Job saved!' : 'Job unsaved');
    } catch { toast.error('Failed to update saved job'); }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col md:flex-row gap-2 mb-6 shadow-sm">
        <div className="flex-1 flex items-center gap-2 px-2">
          <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search jobs, skills, companies..."
            value={filters.search}
            onChange={e => setFilter('search', e.target.value)}
            className="flex-1 outline-none text-slate-800 placeholder-slate-400 text-sm"
          />
          {filters.search && (
            <button onClick={() => setFilter('search', '')} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="hidden md:block w-px bg-slate-200" />
        <div className="flex items-center gap-2 px-2">
          <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Location..."
            value={filters.location}
            onChange={e => setFilter('location', e.target.value)}
            className="outline-none text-slate-800 placeholder-slate-400 text-sm w-32"
          />
        </div>
        <button
          onClick={() => setFilterOpen(!filterOpen)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium text-slate-700 transition-colors"
        >
          <Filter className="w-4 h-4" /> Filters
        </button>
      </div>

      {/* Filters panel */}
      {filterOpen && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Category</label>
            <select
              value={filters.category}
              onChange={e => setFilter('category', e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Categories</option>
              {categories.map(c => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Employment Type</label>
            <select
              value={filters.employmentType}
              onChange={e => setFilter('employmentType', e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {EMPLOYMENT_TYPES.map(t => <option key={t} value={t}>{t === 'all' ? 'All Types' : t.replace('-', ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Work Mode</label>
            <select
              value={filters.workMode}
              onChange={e => setFilter('workMode', e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {WORK_MODES.map(m => <option key={m} value={m}>{m === 'all' ? 'All Modes' : m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Experience Level</label>
            <select
              value={filters.experienceLevel}
              onChange={e => setFilter('experienceLevel', e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {EXP_LEVELS.map(l => <option key={l} value={l}>{l === 'all' ? 'All Levels' : l}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-slate-600">
          {pagination ? `${pagination.total} jobs found` : ''}
        </p>
        <select
          value={filters.sort}
          onChange={e => setFilter('sort', e.target.value)}
          className="text-sm border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        >
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-100 p-5 animate-pulse">
              <div className="flex gap-3">
                <div className="w-11 h-11 bg-slate-200 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-700">No jobs found</h3>
          <p className="text-slate-500 text-sm mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map(job => <JobCard key={job._id} job={job} onToggleSave={handleToggleSave} />)}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <button
            onClick={() => setFilter('page', filters.page - 1)}
            disabled={filters.page === 1}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-slate-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setFilter('page', filters.page + 1)}
            disabled={filters.page === pagination.totalPages}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
