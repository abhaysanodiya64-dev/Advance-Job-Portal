import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle } from 'lucide-react';
import api from '../../lib/api';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get(`/auth/verify-email/${token}`)
      .then(r => { setStatus('success'); setMessage(r.data.message); })
      .catch(err => { setStatus('error'); setMessage(err.response?.data?.message || 'Verification failed'); });
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 text-center">
        {status === 'loading' && (
          <div className="animate-pulse">
            <div className="w-14 h-14 bg-slate-200 rounded-full mx-auto mb-4" />
            <div className="h-5 bg-slate-200 rounded w-3/4 mx-auto" />
          </div>
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-slate-900 mb-2">Email Verified!</h1>
            <p className="text-slate-600 text-sm mb-6">{message}</p>
            <Link to="/login" className="inline-block bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors">
              Sign In Now
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-slate-900 mb-2">Verification Failed</h1>
            <p className="text-slate-600 text-sm mb-6">{message}</p>
            <Link to="/" className="inline-block bg-slate-700 text-white font-semibold px-6 py-3 rounded-xl hover:bg-slate-800 transition-colors">
              Go Home
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
