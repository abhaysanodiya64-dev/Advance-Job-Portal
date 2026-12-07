import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Building2, MapPin, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import api from '../../lib/api';

function CompanyCard({ company }) {
  return (
    <Link
      to={`/companies/${company._id}`}
      className="bg-white rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all p-5 block"
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {company.logo?.url ? (
            <img src={company.logo.url} alt="" className="w-full h-full object-contain p-1" />
          ) : (
            <Building2 className="w-6 h-6 text-slate-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold text-slate-900 truncate">{company.name}</h3>
            {company.verificationStatus === 'approved' && (
              <span className="text-xs text-blue-600" title="Verified Company">✓</span>
            )}
          </div>
          <p className="text-sm text-slate-500 truncate">{company.industry}</p>
        </div>
      </div>

      {company.description && (
        <p className="text-xs text-slate-600 mt-3 line-clamp-2">{company.description}</p>
      )}

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-500 flex items-center gap-1">
          <MapPin className="w-3 h-3" /> {company.location}
        </span>
        <span className="text-xs font-semibold text-blue-600">
          {company.openJobsCount || 0} open positions
        </span>
      </div>
    </Link>
  );
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCompanies = async () => {
      setLoading(true);
      try {
        const res = await api.get('/jobs/companies', { params: { search: search || undefined, page } });
        setCompanies(res.data.data.companies);
        setPagination(res.data.data.pagination);
      } catch {}
      setLoading(false);
    };
    fetchCompanies();
  }, [search, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Browse Companies</h1>
        <p className="text-slate-500 mt-1">Discover top companies and their open positions</p>
      </div>

      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search companies..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-100 p-5 animate-pulse">
              <div className="flex gap-3">
                <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : companies.length === 0 ? (
        <div className="text-center py-16">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No companies found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {companies.map(company => <CompanyCard key={company._id} company={company} />)}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <button
            onClick={() => setPage(p => p - 1)}
            disabled={page === 1}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-slate-600">Page {page} of {pagination.totalPages}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page === pagination.totalPages}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
