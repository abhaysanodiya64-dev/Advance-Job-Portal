import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts';
import { Users, Briefcase, Building2, ClipboardList, Flag, TrendingUp, Shield } from 'lucide-react';
import api from '../../lib/api';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#6366f1', '#ec4899'];

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-5 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color} flex-shrink-0`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-900">{typeof value === 'number' ? value.toLocaleString() : (value ?? 0)}</div>
        <div className="text-sm text-slate-500">{label}</div>
        {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/analytics')
      .then(r => setData(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="animate-pulse space-y-5">
      <div className="h-8 bg-slate-200 rounded w-1/4" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
      </div>
    </div>
  );

  const { stats, monthlyTrends, categoryDistribution, applicationStatusDistribution } = data || {};

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm">Platform Overview — SmartHire</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Total Users" value={stats?.totalUsers} color="bg-blue-500"
          sub={`${stats?.totalJobSeekers || 0} seekers · ${stats?.totalRecruiters || 0} recruiters`} />
        <StatCard icon={Briefcase} label="Total Jobs" value={stats?.totalJobs} color="bg-purple-500"
          sub={`${stats?.activeJobs || 0} active`} />
        <StatCard icon={Building2} label="Companies" value={stats?.totalCompanies} color="bg-indigo-500"
          sub={`${stats?.pendingCompanies || 0} pending verification`} />
        <StatCard icon={ClipboardList} label="Applications" value={stats?.totalApplications} color="bg-green-500" />
        <StatCard icon={Flag} label="Open Reports" value={stats?.openReports} color="bg-red-500" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        {monthlyTrends?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Monthly Trends (Last 6 Months)</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyTrends} margin={{ left: -20, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="users" name="New Users" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="applications" name="Applications" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category Distribution */}
        {categoryDistribution?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-100 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Jobs by Category</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryDistribution} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={90} />
                <Tooltip />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Application Status Distribution */}
      {applicationStatusDistribution?.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Application Status Breakdown</h2>
          <div className="flex flex-col md:flex-row items-center gap-6">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={applicationStatusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                >
                  {applicationStatusDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
              {applicationStatusDistribution.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-xs text-slate-600">{item.name}: <strong>{item.value}</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Manage Users', href: '/admin/users', color: 'bg-blue-50 text-blue-700 border-blue-200' },
          { label: 'Moderate Jobs', href: '/admin/jobs', color: 'bg-purple-50 text-purple-700 border-purple-200' },
          { label: 'Verify Companies', href: '/admin/companies', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'Review Reports', href: '/admin/reports', color: 'bg-red-50 text-red-700 border-red-200' },
        ].map(link => (
          <a key={link.href} href={link.href}
            className={`block border rounded-xl p-4 text-sm font-semibold text-center hover:shadow-sm transition-all ${link.color}`}>
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}
