import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation';
import { getHomePathForRole } from '../routes/ProtectedRoute';

export function RegisterPage() {
  const { isAuthenticated, user, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  if (isAuthenticated && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  const hasMinLen = password.length >= 8 && password.length <= 16;
  const hasUpper = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string | undefined> = {
      name: validateName(name) || undefined,
      email: validateEmail(email) || undefined,
      address: validateAddress(address) || undefined,
      password: validatePassword(password) || undefined,
    };

    if (errors.name || errors.email || errors.address || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const createdUser = await register({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        password,
      });
      showToast('Account created successfully.', 'success');
      navigate(getHomePathForRole(createdUser.role), { replace: true });
    } catch (error) {
      setFormError(extractApiError(error, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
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

        <Link
          to="/login"
          className="px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-300 bg-white rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          Back to Sign In
        </Link>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <section className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8">
          <div>
            <p className="text-xs font-semibold text-blue-700">Customer Registration</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Join the StorePulse directory.
            </h1>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              Create a Normal User account to browse registered stores, search by street or city address, and submit verified 1–5 star ratings.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 space-y-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Account Validation Policy</p>
            <ul className="space-y-2 list-disc pl-4">
              <li>Full name must contain between 20 and 60 characters.</li>
              <li>Email address must be valid and unique across the platform.</li>
              <li>Street address may contain up to 400 characters.</li>
              <li>Password must be 8–16 characters with at least one uppercase letter and one special character.</li>
            </ul>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="max-w-lg w-full mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Create your account</h2>
            <p className="mt-1 text-sm text-slate-600">
              All fields are validated before submission.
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

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {name.trim().length}/60 (min 20)
                  </span>
                </div>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Enter your full name (20–60 characters)"
                  className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    fieldErrors.name ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                  }`}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="you@example.com"
                  className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    fieldErrors.email ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="reg-address" className="block text-sm font-medium text-slate-700">
                    Address
                  </label>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {address.trim().length}/400
                  </span>
                </div>
                <textarea
                  id="reg-address"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
                  }}
                  placeholder="Street address, city, state, postal code"
                  className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    fieldErrors.address ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                  }`}
                />
                {fieldErrors.address && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.address}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="8–16 chars, 1 uppercase, 1 special character"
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
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>
                )}

                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className={`flex items-center gap-1.5 ${hasMinLen ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>8–16 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasUpper ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>1 uppercase letter</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasSpecial ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>1 special character</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Account...' : 'Create Normal User Account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
