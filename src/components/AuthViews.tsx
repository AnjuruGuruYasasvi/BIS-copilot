import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  apiForgotPassword,
  apiGuestLogin,
  apiLogin,
  apiResetPassword,
  apiSignup,
} from '../api';
import type { AppView, AuthUser } from '../types';

interface AuthViewsProps {
  view: 'signup' | 'login' | 'forgot' | 'reset' | 'reset_success';
  onNavigate: (view: AppView) => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export function AuthViews({ view, onNavigate, onAuthenticated }: AuthViewsProps) {
  // Always start empty — never pre-fill or suggest credentials
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const switchView = (next: AppView) => {
    setError(null);
    setInfoMessage(null);
    setPassword('');
    setConfirmPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    onNavigate(next);
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiSignup({ name, email, password });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiLogin({ email, password });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid login credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiGuestLogin();
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enter guest workspace.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiForgotPassword(email);
      setResetToken(res.resetToken);
      setInfoMessage(res.message);
      onNavigate('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset link.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await apiResetPassword({ resetToken, newPassword });
      setNewPassword('');
      setConfirmNewPassword('');
      onNavigate('reset_success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4.25rem)] items-center justify-center bg-[#0B0B0B] px-6 py-12">
      <div className="w-full max-w-[460px] rounded-2xl border border-white/15 bg-[#111111] p-8 sm:p-10">
        {view === 'signup' && (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Start managing BIS standards, compliance audits, and QCO filings.
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSignup} className="mt-6 space-y-4" autoComplete="off">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 pr-11 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-confirm" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="signup-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 pr-11 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Create Account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-[#A1A1AA]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('login')}
                className="font-medium text-white underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Log In
              </button>
            </div>
          </>
        )}

        {view === 'login' && (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Log in to access your BIS Mitra compliance workspace.
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4" autoComplete="off">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-xs font-medium text-[#A1A1AA]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchView('forgot')}
                    className="text-xs text-[#A1A1AA] hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 pr-11 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Log In</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <button
              type="button"
              onClick={handleGuest}
              disabled={loading}
              className="mt-3 flex w-full items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-medium text-white hover:border-white/45 transition-colors cursor-pointer"
            >
              Continue as Guest
            </button>

            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-[#A1A1AA]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="font-medium text-white underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </>
        )}

        {view === 'forgot' && (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Reset Password
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Enter your registered email address to receive a password reset verification.
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {error}
              </div>
            )}

            <form onSubmit={handleForgot} className="mt-6 space-y-4" autoComplete="off">
              <div>
                <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Send Reset Link</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-[#A1A1AA]">
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => switchView('login')}
                className="font-medium text-white underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Back to Log In
              </button>
            </div>
          </>
        )}

        {view === 'reset' && (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Set New Password
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              {infoMessage || 'Choose a new password for your BIS Mitra account.'}
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {error}
              </div>
            )}

            <form onSubmit={handleReset} className="mt-6 space-y-4" autoComplete="off">
              <div>
                <label htmlFor="new-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 pr-11 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-new-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="confirm-new-password"
                    type={showConfirmNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 pr-11 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={showConfirmNewPassword ? 'Hide confirm new password' : 'Show confirm new password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    {showConfirmNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Update Password</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </>
        )}

        {view === 'reset_success' && (
          <div className="py-4 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Password Updated Successfully ✓
            </h1>
            <p className="mt-3 text-sm text-[#A1A1AA]">
              Your account credentials have been securely updated. You can now log in with your new password.
            </p>
            <button
              type="button"
              onClick={() => switchView('login')}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer"
            >
              <span>Log In to Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
