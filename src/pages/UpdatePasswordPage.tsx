import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, Check, Eye, EyeOff, LayoutDashboard, ShieldCheck, Store as StoreIcon, Users } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { NavItem } from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { validatePassword } from '../utils/validation';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function UpdatePasswordPage() {
  const { user, updatePassword } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  const navItems: NavItem[] =
    user?.role === 'admin'
      ? [
          { label: 'Overview', to: '/admin', icon: LayoutDashboard },
          { label: 'Users', to: '/admin/users', icon: Users },
          { label: 'Stores', to: '/admin/stores', icon: StoreIcon },
        ]
      : user?.role === 'store_owner'
      ? [{ label: 'Store Analytics', to: '/owner', icon: LayoutDashboard }]
      : [{ label: 'Store Directory', to: '/user', icon: StoreIcon }];

  const hasLen = newPassword.length >= 8 && newPassword.length <= 16;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

  const handleValidateAndAsk = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string | undefined> = {
      currentPassword: currentPassword ? undefined : 'Current password is required.',
      newPassword: validatePassword(newPassword, 'New password') || undefined,
      confirmPassword:
        confirmPassword !== newPassword ? 'Confirmation password does not match.' : undefined,
    };

    if (!errors.newPassword && currentPassword === newPassword) {
      errors.newPassword = 'New password must be different from your current password.';
    }

    if (errors.currentPassword || errors.newPassword || errors.confirmPassword) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      const msg = await updatePassword(currentPassword, newPassword);
      showToast(msg || 'Password updated successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setConfirmOpen(false);
    } catch (error) {
      setConfirmOpen(false);
      setFormError(extractApiError(error, 'Failed to update password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      breadcrumb="Account / Update Password"
      title="Update Password"
      subtitle="Change your account password. Your new password must meet all complexity requirements."
      navItems={navItems}
    >
      <div className="max-w-xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-200">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Password Security</h2>
            <p className="text-xs text-slate-500">Signed in as {user?.email}</p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleValidateAndAsk} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="current-password" className="block text-sm font-medium text-slate-700">
              Current Password
            </label>
            <input
              id="current-password"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (fieldErrors.currentPassword) setFieldErrors((p) => ({ ...p, currentPassword: undefined }));
              }}
              placeholder="Enter current password"
              className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.currentPassword ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {fieldErrors.currentPassword && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.currentPassword}</p>
            )}
          </div>

          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-slate-700">
              New Password
            </label>
            <input
              id="new-password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: undefined }));
              }}
              placeholder="8–16 characters, 1 uppercase, 1 special character"
              className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.newPassword ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {fieldErrors.newPassword && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.newPassword}</p>
            )}

            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className={`flex items-center gap-1.5 ${hasLen ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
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

          <div>
            <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
              }}
              placeholder="Re-enter new password"
              className={`mt-1.5 block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.confirmPassword ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setShowPasswords((p) => !p)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showPasswords ? 'Hide passwords' : 'Show passwords'}</span>
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Update Password
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm password update"
        description="Are you sure you want to change your account password? You will use the new password on your next sign-in."
        confirmLabel="Update Password"
        loading={submitting}
        onConfirm={handleConfirmUpdate}
        onCancel={() => setConfirmOpen(false)}
      />
    </DashboardLayout>
  );
}
