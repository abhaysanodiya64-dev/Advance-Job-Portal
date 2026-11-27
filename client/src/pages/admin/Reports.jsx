import { useState, useEffect } from 'react';
import { Flag, CheckCircle } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const statusColors = {
  open: 'bg-red-100 text-red-700',
  investigating: 'bg-amber-100 text-amber-700',
  resolved: 'bg-green-100 text-green-700',
  dismissed: 'bg-slate-100 text-slate-500',
};

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('open');

  const fetchReports = (s) => {
    setLoading(true);
    api.get('/admin/reports', { params: { status: s !== 'all' ? s : undefined } })
      .then(r => setReports(r.data?.data?.reports || []))
      .catch(() => toast.error('Failed to load reports'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchReports(statusFilter); }, [statusFilter]);

  const handleUpdate = async (id, status) => {
    try {
      await api.patch(`/admin/reports/${id}`, { status });
      setReports(prev => prev.map(r => r._id === id ? { ...r, status } : r));
      toast.success('Report updated');
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Moderation</h1>
        <p className="text-slate-500 text-sm mt-1">Review reported content from users</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all', 'open', 'investigating', 'resolved', 'dismissed'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors capitalize ${
              statusFilter === s ? 'bg-red-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-red-300'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <Flag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No reports found</p>
          <p className="text-slate-400 text-sm mt-1">Great! No pending {statusFilter !== 'all' ? statusFilter : ''} reports.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map(report => (
            <div key={report._id} className="bg-white rounded-xl border border-slate-100 p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusColors[report.status] || 'bg-slate-100 text-slate-600'}`}>
                      {report.status}
                    </span>
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded capitalize">
                      {report.targetType}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{report.reason}</span>
                  </div>

                  {report.reporter && (
                    <p className="text-xs text-slate-500 mb-1">
                      Reporter: <span className="font-medium">{report.reporter.name}</span> ({report.reporter.email})
                    </p>
                  )}

                  {report.details && (
                    <p className="text-sm text-slate-700 leading-relaxed">{report.details}</p>
                  )}

                  <p className="text-xs text-slate-400 mt-2">
                    Reported: {new Date(report.createdAt).toLocaleString()}
                  </p>
                </div>

                {report.status !== 'resolved' && report.status !== 'dismissed' && (
                  <div className="flex gap-2 flex-shrink-0">
                    {report.status !== 'investigating' && (
                      <button
                        onClick={() => handleUpdate(report._id, 'investigating')}
                        className="text-xs text-amber-600 border border-amber-200 hover:bg-amber-50 px-2.5 py-1.5 rounded-lg font-medium transition-colors"
                      >
                        Investigate
                      </button>
                    )}
                    <button
                      onClick={() => handleUpdate(report._id, 'resolved')}
                      className="inline-flex items-center gap-1 text-xs text-green-600 border border-green-200 hover:bg-green-50 px-2.5 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Resolve
                    </button>
                    <button
                      onClick={() => handleUpdate(report._id, 'dismissed')}
                      className="text-xs text-slate-600 border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
