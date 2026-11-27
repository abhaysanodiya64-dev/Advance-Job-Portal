import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search, MapPin, Briefcase, Zap, TrendingUp, Users, ArrowRight, Building2, Star } from 'lucide-react';
import api from '../../lib/api';

const StatCard = ({ value, label }) => (
  <div className="text-center">
    <div className="text-3xl font-bold text-white">{value}</div>
    <div className="text-blue-200 text-sm mt-1">{label}</div>
  </div>
);

const CategoryCard = ({ name, count, icon }) => (
  <Link
    to={`/jobs?category=${encodeURIComponent(name)}`}
    className="bg-white rounded-xl p-5 border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all group"
  >
    <div className="text-2xl mb-3">{icon}</div>
    <div className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{name}</div>
    <div className="text-sm text-slate-500 mt-1">{count} open positions</div>
  </Link>
);

const JobCard = ({ job }) => (
  <Link
    to={`/jobs/${job._id}`}
    className="bg-white rounded-xl p-5 border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all block"
  >
    <div className="flex items-start gap-3">
      <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
        {job.company?.logo?.url ? (
          <img src={job.company.logo.url} alt={job.company.name} className="w-full h-full object-contain p-1" />
        ) : (
          <Building2 className="w-5 h-5 text-slate-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900 truncate">{job.title}</h3>
        <p className="text-sm text-slate-500 truncate">{job.company?.name}</p>
      </div>
      {job.featured && (
        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
          Featured
        </span>
      )}
    </div>
    <div className="mt-3 flex flex-wrap gap-1.5">
      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-md">{job.workMode}</span>
      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-md">{job.employmentType}</span>
      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-md flex items-center gap-1">
        <MapPin className="w-3 h-3" /> {job.location}
      </span>
    </div>
    {(job.salaryMin > 0 || job.salaryMax > 0) && (
      <p className="mt-2 text-sm font-semibold text-green-600">
        {job.salaryCurrency} {job.salaryMin?.toLocaleString()} – {job.salaryMax?.toLocaleString()}
      </p>
    )}
  </Link>
);

const categoryIcons = {
  'Technology': '💻', 'Engineering': '⚙️', 'Design': '🎨',
  'Marketing': '📢', 'Sales': '📊', 'Finance': '💰',
  'Healthcare': '🏥', 'Education': '📚', 'Remote': '🌍',
  'Data Science': '📈', 'Product': '🚀', 'HR': '👥',
};

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/jobs/featured').then(r => setFeaturedJobs(r.data?.data?.jobs || [])).catch(() => {});
    api.get('/jobs/categories').then(r => setCategories(r.data?.data?.categories || [])).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (location) params.set('location', location);
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 text-white px-4 py-1.5 rounded-full text-sm mb-6 backdrop-blur-sm">
            <Zap className="w-4 h-4 text-yellow-300" />
            AI-Powered Job Matching
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-5" style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            Find Your Dream Job<br />
            <span className="text-yellow-300">Smarter & Faster</span>
          </h1>
          <p className="text-blue-100 text-lg mb-10 max-w-2xl mx-auto">
            Connect with top companies using AI-driven job matching. Upload your resume and get personalized job recommendations.
          </p>

          <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-2xl p-2 flex flex-col md:flex-row gap-2 max-w-3xl mx-auto">
            <div className="flex-1 flex items-center gap-2 px-3">
              <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Job title, skills, or company..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1 py-2 outline-none text-slate-800 placeholder-slate-400 bg-transparent"
              />
            </div>
            <div className="hidden md:block w-px bg-slate-200" />
            <div className="flex items-center gap-2 px-3">
              <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Location or Remote"
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="py-2 outline-none text-slate-800 placeholder-slate-400 bg-transparent w-40"
              />
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
            >
              Search Jobs
            </button>
          </form>

          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {['Remote', 'Full-time', 'Tech', 'Marketing', 'Design'].map(tag => (
              <button
                key={tag}
                onClick={() => navigate(`/jobs?search=${tag}`)}
                className="text-sm text-blue-100 bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-600 py-10">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatCard value="10,000+" label="Active Jobs" />
          <StatCard value="5,000+" label="Companies" />
          <StatCard value="500,000+" label="Job Seekers" />
          <StatCard value="98%" label="Match Accuracy" />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Browse by Category</h2>
              <p className="text-slate-500 mt-1">Explore jobs across popular industries</p>
            </div>
            <Link to="/jobs" className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.slice(0, 12).map(cat => (
              <CategoryCard
                key={cat.name}
                name={cat.name}
                count={cat.count}
                icon={categoryIcons[cat.name] || '🏢'}
              />
            ))}
          </div>
        </section>
      )}

      {/* Featured Jobs */}
      {featuredJobs.length > 0 && (
        <section className="bg-slate-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Featured Jobs</h2>
                <p className="text-slate-500 mt-1">Hand-picked opportunities from top companies</p>
              </div>
              <Link to="/jobs" className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1">
                All Jobs <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredJobs.map(job => <JobCard key={job._id} job={job} />)}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-8 text-white">
            <Briefcase className="w-10 h-10 text-blue-200 mb-4" />
            <h3 className="text-xl font-bold mb-2">Looking for a Job?</h3>
            <p className="text-blue-100 mb-6 text-sm">Create your profile, upload your resume and let AI match you with the perfect opportunity.</p>
            <Link to="/register?role=jobseeker" className="inline-flex items-center gap-2 bg-white text-blue-600 font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-50 transition-colors text-sm">
              Create Profile <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl p-8 text-white">
            <Users className="w-10 h-10 text-purple-200 mb-4" />
            <h3 className="text-xl font-bold mb-2">Hiring Talent?</h3>
            <p className="text-purple-100 mb-6 text-sm">Post jobs and let our AI screen and match the best candidates from thousands of applicants.</p>
            <Link to="/register?role=recruiter" className="inline-flex items-center gap-2 bg-white text-purple-600 font-semibold px-5 py-2.5 rounded-lg hover:bg-purple-50 transition-colors text-sm">
              Post Jobs Free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
