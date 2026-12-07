import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend
} from 'recharts';
import { Briefcase, Eye, Users, TrendingUp, PlusCircle, Calendar, ArrowRight } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        <div className="text-sm text-slate-500">{label}</div>
      </div>
    </div>
  );
}

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/recruiter/analytics')
      .then(r => setData(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="animate-pulse space-y-5">
      <div className="h-8 bg-slate-200 rounded w-1/3" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
    </div>
  );

  const { stats, pipelineChart, monthlyTrends, jobPerformance, upcomingInterviews, company } = data || {};

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.name?.split(' ')[0]}! 🚀
          </h1>
          <p className="text-slate-500 text-sm mt-1">{company?.name || 'Your Recruiter Dashboard'}</p>
        </div>
        <Link
          to="/recruiter/jobs/post"
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <PlusCircle className="w-4 h-4" /> Post New Job
        </Link>
      </div>

      {/* Company setup prompt */}
      {!company && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 flex items-start gap-3">
          <span className="text-purple-500 text-lg">🏢</span>
          <div>
            <p className="text-sm font-semibold text-purple-800">Set up your company profile</p>
            <p className="text-xs text-purple-700 mt-0.5">Complete your company profile to start posting jobs.</p>
            <Link to="/recruiter/profile" className="text-xs text-purple-600 font-medium hover:underline mt-1 inline-block">
              Set up now →
            </Link>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Briefcase} label="Active Jobs" value={stats?.activeJobs || 0} color="bg-purple-500" />
        <StatCard icon={Users} label="Total Applications" value={stats?.totalApplications || 0} color="bg-blue-500" />
        <StatCard icon={TrendingUp} label="Shortlisted" value={stats?.shortlistedCount || 0} color="bg-indigo-500" />
        <StatCard icon={Eye} label="Total Views" value={stats?.totalViews || 0} color="bg-green-500" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pipeline chart */}
        {pipelineChart?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Application Pipeline</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pipelineChart} margin={{ left: -20 }}>
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Monthly trends */}
        {monthlyTrends?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Monthly Trends</h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={monthlyTrends} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="applications" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="shortlisted" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Job Performance */}
      {jobPerformance?.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Job Performance</h2>
            <Link to="/recruiter/jobs" className="text-sm text-purple-600 hover:underline flex items-center gap-1">
              All Jobs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={jobPerformance} margin={{ left: -20 }}>
              <XAxis dataKey="title" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="views" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="applications" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Upcoming Interviews */}
      <div className="bg-white rounded-xl border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Upcoming Interviews</h2>
        </div>
        {!upcomingInterviews?.length ? (
          <div className="text-center py-6 text-slate-500 text-sm">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No upcoming interviews scheduled
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingInterviews.map(interview => (
              <div key={interview._id} className="p-3 bg-purple-50 rounded-lg flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{interview.candidate?.name}</p>
                  <p className="text-xs text-slate-500">
                    {interview.job?.title} · {interview.round} ({interview.mode}) · {new Date(interview.scheduledAt).toLocaleString()}
                  </p>
                </div>
                {interview.meetingLinkOrLocation && (
                  interview.meetingLinkOrLocation.startsWith('http') ? (
                    <a href={interview.meetingLinkOrLocation} target="_blank" rel="noopener noreferrer" className="text-xs text-purple-600 font-medium hover:underline">
                      Join Meeting
                    </a>
                  ) : (
                    <span className="text-xs text-slate-600">📍 {interview.meetingLinkOrLocation}</span>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
