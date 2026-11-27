import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Briefcase, ChevronRight, Bookmark, BookmarkX } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function SavedJobs() {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/jobseeker/saved-jobs')
      .then(r => setSavedJobs(r.data?.data?.savedJobs || []))
      .catch(() => toast.error('Failed to load saved jobs'))
      .finally(() => setLoading(false));
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      await api.post(`/jobseeker/saved-jobs/${jobId}`);
      setSavedJobs(prev => prev.filter(s => s.job?._id !== jobId));
      toast.success('Removed from saved jobs');
    } catch { toast.error('Failed'); }
  };

  if (loading) return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Jobs</h1>
        <p className="text-slate-500 text-sm mt-1">{savedJobs.length} job{savedJobs.length !== 1 ? 's' : ''} saved</p>
      </div>

      {savedJobs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <Bookmark className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-700">No saved jobs yet</h3>
          <p className="text-sm text-slate-500 mt-1">Save interesting jobs to review them later</p>
          <Link to="/jobs" className="mt-4 inline-block text-blue-600 font-medium hover:underline">Browse Jobs →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {savedJobs.map(saved => {
            const job = saved.job;
            if (!job) return null;
            return (
              <div key={saved._id} className="bg-white rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-sm transition-all p-5">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/jobs/${job._id}`} className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {job.company?.logo?.url ? (
                        <img src={job.company.logo.url} alt="" className="w-full h-full object-contain p-1" />
                      ) : <Building2 className="w-5 h-5 text-slate-400" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 hover:text-blue-600">{job.title}</h3>
                      <p className="text-sm text-slate-500">{job.company?.name}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded capitalize">{job.workMode}</span>
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded capitalize">{job.employmentType}</span>
                        <span className="text-xs text-slate-500 flex items-center gap-0.5"><MapPin className="w-3 h-3" />{job.location}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link to={`/jobs/${job._id}`} className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
                      Apply <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={() => handleUnsave(job._id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                      title="Remove from saved"
                    >
                      <BookmarkX className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
