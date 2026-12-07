import { useState, useEffect } from 'react';
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/admin/activity-logs', { params: { page } })
      .then((r) => {
        setLogs(r.data?.data?.logs || []);
        setPagination(r.data?.data?.pagination);
      })
      .catch(() => toast.error('Failed to load activity logs'))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-6 h-6 text-red-600" /> Activity Logs
        </h1>
        <p className="text-slate-500 text-sm mt-1">Audit trail of platform actions</p>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-2">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-14 bg-slate-200 rounded-lg" />)}
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center text-slate-500">
          No activity logs recorded yet.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-100 divide-y divide-slate-50">
          {logs.map((log) => (
            <div key={log._id} className="p-4 flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{log.action}</span>
                  <span className="text-xs text-slate-500 capitalize">{log.actorRole}</span>
                  {log.actor && <span className="text-xs font-medium text-slate-700">· {log.actor.name} ({log.actor.email})</span>}
                </div>
                <p className="text-sm text-slate-800 mt-1">{log.description}</p>
              </div>
              <span className="text-xs text-slate-400 flex-shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-slate-600">Page {page} of {pagination.totalPages}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page === pagination.totalPages} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
