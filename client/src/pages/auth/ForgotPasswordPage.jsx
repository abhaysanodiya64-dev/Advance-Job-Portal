import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Mail } from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [previewToken, setPreviewToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setPreviewToken(res.data?.data?.resetPreviewToken || '');
      setSent(true);
      toast.success('Reset link sent if account exists');
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 justify-center mb-4">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Forgot Password?</h1>
          <p className="text-slate-500 text-sm mt-1">Enter your email and we'll send a reset link</p>
        </div>

        {sent ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-7 h-7 text-green-600" />
            </div>
            <h3 className="font-semibold text-slate-900">Check your email</h3>
            <p className="text-sm text-slate-500">If an account exists for <strong>{email}</strong>, you'll receive a password reset link.</p>
            {previewToken && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs">
                <p className="text-blue-800 font-medium mb-1">Dev Preview Link:</p>
                <Link to={`/reset-password/${previewToken}`} className="text-blue-600 font-semibold underline">
                  Reset Password Now →
                </Link>
              </div>
            )}
            <Link to="/login" className="mt-4 inline-block text-blue-600 font-medium hover:underline text-sm">Back to login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <Link to="/login" className="block text-center text-sm text-slate-600 hover:text-blue-600">
              Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
