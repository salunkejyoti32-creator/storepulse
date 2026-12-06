import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { validateEmail } from '../utils/validation';
import { getHomePathForRole } from '../routes/ProtectedRoute';

const DEMO_ACCOUNTS = [
  {
    role: 'System Administrator',
    email: 'admin@storepulse.io',
    password: 'Admin@1234',
    summary: 'Manage users, assign store owners, and inspect platform analytics.',
  },
  {
    role: 'Normal User',
    email: 'ananya.user@storepulse.io',
    password: 'User@12345',
    summary: 'Browse stores, search by location, and submit or update 1–5 ratings.',
  },
  {
    role: 'Store Owner',
    email: 'vikram.owner@storepulse.io',
    password: 'Owner@1234',
    summary: 'Track store average rating, total review count, and customer feedback.',
  },
];

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  if (isAuthenticated && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const emailErr = validateEmail(email);
    const passwordErr = password ? null : 'Password is required.';
    if (emailErr || passwordErr) {
      setFieldErrors({
        email: emailErr || undefined,
        password: passwordErr || undefined,
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      showToast(`Welcome back, ${signedInUser.name}.`, 'success');
      navigate(getHomePathForRole(signedInUser.role), { replace: true });
    } catch (error) {
      const msg = extractApiError(error, 'Invalid email address or password.');
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoCredentials = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 lg:px-12 h-16 flex items-center justify-between gap-8">
        <Link to="/login" className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <span className="text-lg font-bold tracking-tight">StorePulse</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            to="/register"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        {/* Left Context & Demo Access Panel */}
        <section className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Role-Based Store Rating Platform
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
              Transparent store ratings across every storefront.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              One unified sign-in routes System Administrators, Store Owners, and Customers to dedicated dashboards backed by real-time SQL rating aggregation.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <h2 className="text-xs font-semibold text-slate-700">
              Quick Demo Credentials (Click to Fill)
            </h2>
            <div className="mt-3 space-y-2.5">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => applyDemoCredentials(demo.email, demo.password)}
                  className="w-full text-left rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 px-4 py-3 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-slate-900">{demo.role}</span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {demo.email} · {demo.password}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{demo.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Sign-In Form */}
        <section className="lg:col-span-6 flex flex-col justify-center bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to your account</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter your registered email address and password to continue.
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="name@company.com"
                  className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    fieldErrors.email ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Enter your password"
                    className={`block w-full rounded-lg border pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                      fieldErrors.password ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New customer?{' '}
              <Link to="/register" className="font-semibold text-blue-700 hover:underline">
                Register a normal user account
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
