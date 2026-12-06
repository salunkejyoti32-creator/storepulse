import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { adminApi, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { OwnerOption, Store } from '../../types';
import { validateAddress, validateEmail, validateName } from '../../utils/validation';

interface AddStoreModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (store: Store) => void;
}

export function AddStoreModal({ open, onClose, onCreated }: AddStoreModalProps) {
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [ownerId, setOwnerId] = useState<string>('');
  const [owners, setOwners] = useState<OwnerOption[]>([]);
  const [loadingOwners, setLoadingOwners] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingOwners(true);
    adminApi
      .getStoreOwners()
      .then((list) => {
        if (!cancelled) setOwners(list);
      })
      .catch(() => {
        if (!cancelled) setOwners([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingOwners(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const resetForm = () => {
    setName('');
    setEmail('');
    setAddress('');
    setOwnerId('');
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
    };

    if (errors.name || errors.email || errors.address) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await adminApi.createStore({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        ownerId: ownerId ? Number(ownerId) : null,
      });
      showToast(`Registered store "${created.name}".`, 'success');
      resetForm();
      onCreated(created);
      onClose();
    } catch (error) {
      setFormError(extractApiError(error, 'Failed to register store.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-store-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="add-store-title" className="text-base font-semibold text-slate-900">
              Register New Store
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a storefront and optionally assign a Store Owner account.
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
              <label htmlFor="as-name" className="block text-sm font-medium text-slate-700">
                Store Name
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {name.trim().length}/60 (min 20)
              </span>
            </div>
            <input
              id="as-name"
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

          <div>
            <label htmlFor="as-email" className="block text-sm font-medium text-slate-700">
              Store Contact Email
            </label>
            <input
              id="as-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="contact@storefront.com"
              className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                fieldErrors.email ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="as-owner" className="block text-sm font-medium text-slate-700">
              Assign Store Owner
            </label>
            <select
              id="as-owner"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              disabled={loadingOwners}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">
                {loadingOwners ? 'Loading store owners...' : 'Unassigned (assign later)'}
              </option>
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name} ({owner.email})
                </option>
              ))}
            </select>
            {owners.length === 0 && !loadingOwners && (
              <p className="mt-1 text-xs text-slate-500">
                No Store Owner accounts available yet. Create a user with role Store Owner first.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="as-address" className="block text-sm font-medium text-slate-700">
                Store Address
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {address.trim().length}/400
              </span>
            </div>
            <textarea
              id="as-address"
              rows={2}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (fieldErrors.address) setFieldErrors((p) => ({ ...p, address: undefined }));
              }}
              placeholder="Physical storefront address"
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
              {submitting ? 'Registering Store...' : 'Register Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
