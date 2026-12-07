import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Briefcase, ClipboardList, Bookmark, TrendingUp, Calendar, ArrowRight, Sparkles, MailCheck } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const COLORS = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981', '#ef4444', '#06b6d4', '#6b7280'];

function StatCard({ icon: Icon, label, value, color, to }) {
  const content = (
    <div className={`bg-white rounded-xl border border-slate-100 p-5 flex items-center gap-4 hover:shadow-md transition-all ${to ? 'cursor-pointer' : ''}`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        <div className="text-sm text-slate-500">{label}</div>
      </div>
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

const statusColors = {
  Applied: '#3b82f6',
  'Under Review': '#f59e0b',
  Shortlisted: '#8b5cf6',
  'Interview Scheduled': '#6366f1',
  Selected: '#10b981',
  Rejected: '#ef4444',
  Withdrawn: '#6b7280',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/jobseeker/dashboard').then((r) => setData(r.data.data)).catch(() => {}),
      api.get('/ai/recommendations').then((r) => setRecommendations(r.data?.data?.recommendations || [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await api.post('/auth/resend-verification');
      const previewToken = res.data?.data?.verificationPreviewToken;
      if (previewToken) {
        toast.success('Verification link ready! Opening verification...');
        window.open(`/verify-email/${previewToken}`, '_blank');
      } else {
        toast.success(res.data?.message || 'Verification email sent');
      }
    } catch {
      toast.error('Failed to resend verification email');
    } finally {
      setResending(false);
    }
  };

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 bg-slate-200 rounded w-1/3" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
    </div>
  );

  const { stats, statusChart, recentApplications, upcomingInterviews } = data || {};

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Profile Completeness: <strong className="text-blue-600">{stats?.profileCompleteness || 20}%</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/jobseeker/ai-tools" className="inline-flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Sparkles className="w-4 h-4" /> AI Career Tools
          </Link>
          <Link to="/jobs" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Briefcase className="w-4 h-4" /> Browse Jobs
          </Link>
        </div>
      </div>

      {/* Email verification banner */}
      {!user?.isEmailVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <span className="text-amber-500 text-lg">⚠️</span>
            <div>
              <p className="text-sm font-semibold text-amber-800">Email not verified</p>
              <p className="text-xs text-amber-700 mt-0.5">Verify your email to boost recruiter trust.</p>
            </div>
          </div>
          <button
            onClick={handleResendVerification}
            disabled={resending}
            className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-60"
          >
            <MailCheck className="w-3.5 h-3.5" />
            {resending ? 'Sending...' : 'Verify Email'}
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={ClipboardList} label="Total Applications" value={stats?.totalApplications || 0} color="bg-blue-500" to="/jobseeker/applications" />
        <StatCard icon={TrendingUp} label="Shortlisted" value={stats?.shortlistedCount || 0} color="bg-purple-500" />
        <StatCard icon={Calendar} label="Upcoming Interviews" value={stats?.interviewsCount || 0} color="bg-indigo-500" />
        <StatCard icon={Bookmark} label="Saved Jobs" value={stats?.savedJobsCount || 0} color="bg-green-500" to="/jobseeker/saved-jobs" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Application Status Chart */}
        {statusChart?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Applications by Status</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={statusChart}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value }) => `${name}: ${value}`}
                  labelLine={false}
                >
                  {statusChart.map((entry, i) => (
                    <Cell key={i} fill={statusColors[entry.name] || COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Upcoming Interviews */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Upcoming Interviews</h2>
          </div>
          {!upcomingInterviews?.length ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No upcoming interviews
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.map((interview) => (
                <div key={interview._id} className="p-3 bg-indigo-50 rounded-lg space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{interview.job?.title}</p>
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded capitalize">{interview.mode}</span>
                  </div>
                  <p className="text-xs text-slate-600">{interview.round} · {interview.durationMinutes} min</p>
                  <p className="text-xs text-slate-500">
                    📅 {new Date(interview.scheduledAt).toLocaleDateString()} at {new Date(interview.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {interview.meetingLinkOrLocation && (
                    interview.meetingLinkOrLocation.startsWith('http') ? (
                      <a href={interview.meetingLinkOrLocation} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 font-medium hover:underline inline-block">
                        Join Meeting →
                      </a>
                    ) : (
                      <p className="text-xs text-slate-600">📍 {interview.meetingLinkOrLocation}</p>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Job Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" /> AI Recommended Jobs For You
            </h2>
            <Link to="/jobseeker/ai-tools" className="text-sm text-indigo-600 hover:underline flex items-center gap-1">
              More AI Tools <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.slice(0, 3).map((rec) => (
              <Link key={rec.job._id} to={`/jobs/${rec.job._id}`} className="border border-slate-100 hover:border-indigo-200 rounded-xl p-4 transition-all block">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                    {rec.matchScore}% Match
                  </span>
                  <span className="text-xs text-slate-400 capitalize">{rec.job.workMode}</span>
                </div>
                <h3 className="font-semibold text-slate-900 text-sm truncate">{rec.job.title}</h3>
                <p className="text-xs text-slate-500 truncate">{rec.job.company?.name} · {rec.job.location}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Applications */}
      <div className="bg-white rounded-xl border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Recent Applications</h2>
          <Link to="/jobseeker/applications" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {!recentApplications?.length ? (
          <div className="text-center py-8">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No applications yet</p>
            <Link to="/jobs" className="mt-2 inline-block text-blue-600 text-sm hover:underline">Browse Jobs →</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 uppercase border-b border-slate-100">
                  <th className="text-left pb-3 font-semibold">Job</th>
                  <th className="text-left pb-3 font-semibold">Company</th>
                  <th className="text-left pb-3 font-semibold">Status</th>
                  <th className="text-left pb-3 font-semibold">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentApplications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 font-medium text-slate-900">{app.job?.title || 'N/A'}</td>
                    <td className="py-3 text-slate-600">{app.company?.name || '—'}</td>
                    <td className="py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        app.status === 'Selected' ? 'bg-green-100 text-green-700' :
                        app.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                        app.status === 'Shortlisted' ? 'bg-purple-100 text-purple-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500">{new Date(app.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
