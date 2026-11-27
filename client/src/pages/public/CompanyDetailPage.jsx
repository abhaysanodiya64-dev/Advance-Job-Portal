import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Building2, MapPin, ExternalLink, Users, Calendar, Briefcase, Star, ChevronLeft } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function CompanyDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    api.get(`/jobs/companies/${id}`)
      .then(r => setData(r.data.data))
      .catch(() => toast.error('Company not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await api.post(`/jobs/companies/${id}/reviews`, reviewForm);
      toast.success('Review submitted!');
      setData(prev => ({
        ...prev,
        reviews: [res.data.data.review, ...prev.reviews.filter(r => r.author?._id !== user._id)],
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return (
    <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse space-y-4">
      <div className="h-8 bg-slate-200 rounded w-1/2" />
      <div className="h-32 bg-slate-200 rounded" />
    </div>
  );

  if (!data) return null;
  const { company, jobs, reviews } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/companies" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-blue-600 mb-5">
        <ChevronLeft className="w-4 h-4" /> All Companies
      </Link>

      {/* Company Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 mb-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {company.logo?.url ? (
              <img src={company.logo.url} alt="" className="w-full h-full object-contain p-1" />
            ) : <Building2 className="w-8 h-8 text-slate-400" />}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
              {company.verificationStatus === 'verified' && (
                <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full">✓ Verified</span>
              )}
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
              {company.industry && <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> {company.industry}</span>}
              {company.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {company.location}</span>}
              {company.companySize && <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {company.companySize}</span>}
              {company.foundedYear && <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> Founded {company.foundedYear}</span>}
            </div>
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
                {company.website} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {company.description && (
          <p className="mt-4 text-slate-700 leading-relaxed text-sm">{company.description}</p>
        )}

        {company.benefits?.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Benefits</h3>
            <div className="flex flex-wrap gap-2">
              {company.benefits.map(b => (
                <span key={b} className="bg-green-50 text-green-700 text-xs px-2.5 py-1 rounded-full">{b}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Open Jobs */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Open Positions ({jobs.length})</h2>
          {jobs.length === 0 ? (
            <p className="text-slate-500 text-sm">No open positions currently</p>
          ) : (
            <div className="space-y-3">
              {jobs.map(job => (
                <Link
                  key={job._id}
                  to={`/jobs/${job._id}`}
                  className="bg-white rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-sm transition-all p-4 block"
                >
                  <h4 className="font-semibold text-slate-900 hover:text-blue-600">{job.title}</h4>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded capitalize">{job.workMode}</span>
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded capitalize">{job.employmentType}</span>
                    <span className="text-xs text-slate-500">{job.location}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Reviews */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Reviews ({reviews.length})</h2>

          {user?.role === 'jobseeker' && (
            <form onSubmit={submitReview} className="bg-white rounded-xl border border-slate-100 p-4 mb-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Write a Review</h3>
              <div className="mb-3">
                <label className="text-xs text-slate-500 mb-1 block">Rating</label>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewForm(f => ({ ...f, rating: n }))}
                      className={`text-xl ${n <= reviewForm.rating ? 'text-amber-400' : 'text-slate-300'}`}
                    >★</button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                placeholder="Review title"
                value={reviewForm.title}
                onChange={e => setReviewForm(f => ({ ...f, title: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 mb-2"
              />
              <textarea
                placeholder="Share your experience..."
                value={reviewForm.comment}
                onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
                rows={3}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-3"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}

          {reviews.length === 0 ? (
            <p className="text-slate-500 text-sm">No reviews yet</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((review, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-900 text-sm">{review.title || 'Review'}</span>
                    <span className="text-amber-400 text-sm">{'★'.repeat(review.rating)}</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-1">{review.author?.name}</p>
                  {review.comment && <p className="text-sm text-slate-700">{review.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
