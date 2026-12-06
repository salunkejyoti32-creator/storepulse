import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { adminApi, extractApiError } from '../../services/api';
import type { UserDetailsPayload } from '../../types';
import { formatRoleLabel } from '../../utils/validation';
import { StarRatingDisplay } from '../StarRating';

interface UserDetailsModalProps {
  userId: number | null;
  onClose: () => void;
}

export function UserDetailsModal({ userId, onClose }: UserDetailsModalProps) {
  const [data, setData] = useState<UserDetailsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    adminApi
      .getUserDetails(userId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(extractApiError(err, 'Failed to load user details.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-details-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 shrink-0">
          <div>
            <h2 id="user-details-title" className="text-base font-semibold text-slate-900">
              User Profile Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Account record and associated store performance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {loading && (
            <div className="space-y-3">
              <div className="h-5 w-48 bg-slate-100 rounded animate-pulse" />
              <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && data && (
            <>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 border-b border-slate-200 pb-6">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Full Name</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{data.user.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Role</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {formatRoleLabel(data.user.role)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Email Address</dt>
                  <dd className="mt-1 font-mono text-xs text-slate-800">{data.user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">User ID</dt>
                  <dd className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                    #{data.user.id}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-500">Address</dt>
                  <dd className="mt-1 text-sm text-slate-800">{data.user.address}</dd>
                </div>
              </dl>

              {data.user.role === 'store_owner' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Assigned Stores ({data.stores?.length || 0})
                    </h3>
                    {!data.stores || data.stores.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">
                        No stores are currently assigned to this Store Owner.
                      </p>
                    ) : (
                      <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-lg">
                        {data.stores.map((store) => (
                          <div
                            key={store.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{store.name}</p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {store.email} · {store.address}
                              </p>
                            </div>
                            <StarRatingDisplay
                              value={store.overall_rating}
                              count={store.total_ratings}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Customer Ratings Received ({data.submittedRatings?.length || 0})
                    </h3>
                    {!data.submittedRatings || data.submittedRatings.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">
                        No customer ratings have been submitted for this owner&apos;s stores yet.
                      </p>
                    ) : (
                      <div className="mt-3 overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-3.5 py-2.5 text-left text-xs font-semibold text-slate-600">
                                Customer
                              </th>
                              <th className="px-3.5 py-2.5 text-left text-xs font-semibold text-slate-600">
                                Store
                              </th>
                              <th className="px-3.5 py-2.5 text-right text-xs font-semibold text-slate-600">
                                Rating
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 bg-white">
                            {data.submittedRatings.map((item) => (
                              <tr key={item.id}>
                                <td className="px-3.5 py-2.5">
                                  <p className="font-medium text-slate-900">{item.user_name}</p>
                                  <p className="font-mono text-xs text-slate-500">{item.user_email}</p>
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700">{item.store_name}</td>
                                <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                  {item.rating} / 5
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="border-t border-slate-200 px-6 py-3.5 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
