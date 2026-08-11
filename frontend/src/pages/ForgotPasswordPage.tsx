import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/api';
import { Lock, Mail, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide your email address.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const data = await authService.forgotPassword(email);
      setSuccess(data.message || 'Password reset link has been dispatched to your email.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to dispatch recovery link. Verify the email exists.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-2xl font-black text-center mb-1.5 text-slate-900">Reset Password</h3>
      <p className="text-sm text-slate-500 text-center mb-8">Enter email to recover access details</p>

      {error && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-250 text-emerald-800 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {!success ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-[#FFBA00] hover:bg-[#FF9F00] disabled:bg-[#FFBA00]/40 text-black font-black rounded-2xl text-sm transition-all shadow-lg shadow-emerald-500/10 border border-yellow-400 cursor-pointer active:scale-98"
          >
            {loading ? 'Sending link...' : 'Send Recovery Link'}
          </button>
        </form>
      ) : (
        <div className="text-center mt-4">
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            We have sent a secure password reset link to your email address. Please follow the instructions to configure a new password.
          </p>
        </div>
      )}

      <p className="mt-7 text-center text-sm text-slate-500 flex items-center justify-center gap-1.5 font-bold">
        <ArrowLeft className="w-4 h-4 text-slate-500" />
        <Link to="/login" className="text-emerald-600 hover:text-emerald-500 font-extrabold transition-colors">
          Return to Sign In
        </Link>
      </p>
    </div>
  );
};
