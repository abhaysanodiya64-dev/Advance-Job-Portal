import { useState, useEffect } from 'react';
import { Search, CheckCircle, XCircle, Building2 } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const verifyColors = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/admin/companies', { params: { search: search || undefined } })
      .then(r => setCompanies(r.data?.data?.companies || []))
      .catch(() => toast.error('Failed to load companies'))
      .finally(() => setLoading(false));
  }, [search]);

  const handleVerify = async (id, status) => {
    try {
      await api.patch(`/admin/companies/${id}/verify`, { verificationStatus: status });
      setCompanies(prev => prev.map(c => c._id === id ? { ...c, verificationStatus: status } : c));
      toast.success(`Company ${status}`);
    } catch { toast.error('Failed to update'); }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Company Management</h1>
        <p className="text-slate-500 text-sm mt-1">Verify and manage company profiles</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search companies..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      {loading ? (
        <div className="animate-pulse space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 bg-slate-200 rounded-lg" />)}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Company</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Industry</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Created</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {companies.map(company => (
                <tr key={company._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                        {company.logo?.url ? <img src={company.logo.url} alt="" className="w-full h-full object-contain p-0.5" /> : <Building2 className="w-4 h-4 text-slate-400" />}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{company.name}</div>
                        <div className="text-xs text-slate-500">{company.location}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{company.industry}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${verifyColors[company.verificationStatus] || 'bg-slate-100 text-slate-600'}`}>
                      {company.verificationStatus || 'pending'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(company.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {company.verificationStatus !== 'approved' && (
                        <button onClick={() => handleVerify(company._id, 'approved')}
                          className="inline-flex items-center gap-1 text-xs text-green-600 border border-green-200 hover:bg-green-50 px-2 py-1 rounded-lg">
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {company.verificationStatus !== 'rejected' && (
                        <button onClick={() => handleVerify(company._id, 'rejected')}
                          className="inline-flex items-center gap-1 text-xs text-red-600 border border-red-200 hover:bg-red-50 px-2 py-1 rounded-lg">
                          <XCircle className="w-3.5 h-3.5" /> Reject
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
    </div>
  );
}
