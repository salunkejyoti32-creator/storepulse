import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, X } from 'lucide-react';
import { adminApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { User, UserRole } from '../../types';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation';

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (user: User) => void;
}

export function AddUserModal({ open, onClose, onCreated }: AddUserModalProps) {
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  if (!open) return null;

  const resetForm = () => {
    setName('');
    setEmail('');
    setAddress('');
    setPassword('');
    setRole('user');
    setFieldErrors({});
    setFormError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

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
      const created = await adminApi.createUser({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        password,
        role,
      });
      showToast(`Created account for ${created.name}.`, 'success');
      resetForm();
      onCreated(created);
      onClose();
    } catch (error) {
      setFormError(extractApiError(error, 'Failed to create user account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-user-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="add-user-title" className="text-base font-semibold text-slate-900">
              Add New User
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Create a System Administrator, Store Owner, or Normal User account.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="au-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {name.trim().length}/60 (min 20)
              </span>
            </div>
            <input
              id="au-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="20–60 characters"
              className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.name ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="au-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="au-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
                placeholder="user@storepulse.io"
                className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  fieldErrors.email ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                }`}
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="au-role" className="block text-sm font-medium text-slate-700">
                Account Role
              </label>
              <select
                id="au-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="user">Normal User</option>
                <option value="store_owner">Store Owner</option>
                <option value="admin">System Administrator</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="au-password" className="block text-sm font-medium text-slate-700">
              Initial Password
            </label>
            <div className="relative mt-1">
              <input
                id="au-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="8–16 chars, 1 uppercase, 1 special char"
                className={`block w-full rounded-lg border pl-3 pr-10 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  fieldErrors.password ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="au-address" className="block text-sm font-medium text-slate-700">
                Address
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {address.trim().length}/400
              </span>
            </div>
            <textarea
              id="au-address"
              rows={2}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
              }}
              placeholder="Full mailing or business address"
              className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.address ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.address && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.address}</p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap disabled:opacity-60"
            >
              {submitting ? 'Creating User...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
