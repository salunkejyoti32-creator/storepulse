import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Search, Star, Store as StoreIcon, X } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { NavItem } from '../layouts/DashboardLayout';
import { extractApiError, userApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Store } from '../types';
import { SortableHeader } from '../components/SortableHeader';
import { StarRatingDisplay, StarRatingInput } from '../components/StarRating';
import { validateRating } from '../utils/validation';

const USER_NAV: NavItem[] = [
  { label: 'Store Directory', to: '/user', icon: StoreIcon },
];

export function UserDashboardPage() {
  const { showToast } = useToast();

  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

  // Rating modal state
  const [ratingTarget, setRatingTarget] = useState<Store | null>(null);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        sortBy,
        sortOrder,
      };
      if (search.trim()) params.search = search.trim();
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (addressFilter.trim()) params.address = addressFilter.trim();

      const list = await userApi.getStores(params);
      setStores(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load stores.'));
    } finally {
      setLoading(false);
    }
  }, [search, nameFilter, addressFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
  };

  const openRatingModal = (store: Store) => {
    setRatingTarget(store);
    setSelectedRating(store.user_rating || 0);
    setRatingError(null);
  };

  const handleSaveRating = async () => {
    if (!ratingTarget) return;
    const err = validateRating(selectedRating);
    if (err) {
      setRatingError(err);
      return;
    }

    setRatingError(null);
    setSubmittingRating(true);
    try {
      const isModifying = ratingTarget.user_rating !== null;
      const response = isModifying
        ? await userApi.updateRating({ storeId: ratingTarget.id, rating: selectedRating })
        : await userApi.submitRating({ storeId: ratingTarget.id, rating: selectedRating });

      showToast(response.message, 'success');
      setStores((prev) =>
        prev.map((s) =>
          s.id === ratingTarget.id
            ? {
                ...s,
                user_rating: response.data.rating,
                overall_rating: response.data.overall_rating,
                total_ratings: response.data.total_ratings,
              }
            : s
        )
      );
      setRatingTarget(null);
    } catch (err) {
      setRatingError(extractApiError(err, 'Failed to save rating.'));
    } finally {
      setSubmittingRating(false);
    }
  };

  const ratedCount = stores.filter((s) => s.user_rating !== null).length;

  return (
    <DashboardLayout
      breadcrumb="Customer / Store Directory"
      title="Store Directory & Ratings"
      subtitle="Search registered stores by name or address, inspect overall ratings, and submit or update your 1–5 star rating."
      navItems={USER_NAV}
    >
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 mb-6">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Registered Stores Available</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : stores.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Stores You Have Rated</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : ratedCount}
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by store name or address..."
              aria-label="Search stores by name or address"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <input
            type="text"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Filter by store name..."
            aria-label="Filter by store name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={addressFilter}
              onChange={(e) => setAddressFilter(e.target.value)}
              placeholder="Filter by address..."
              aria-label="Filter by store address"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {(search || nameFilter || addressFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setNameFilter('');
                  setAddressFilter('');
                }}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr>
                <SortableHeader
                  label="Store Name"
                  field="name"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Store Address"
                  field="address"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Overall Rating"
                  field="overall_rating"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Your Rating"
                  field="user_rating"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 border-b border-slate-200 bg-slate-50/70">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-4" colSpan={5}>
                      <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : stores.length === 0 ? (
                <tr>
                  <td className="px-4 py-12 text-center text-sm text-slate-500" colSpan={5}>
                    No registered stores match your search criteria.
                  </td>
                </tr>
              ) : (
                stores.map((store) => (
                  <tr key={store.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {store.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-sm">
                      {store.address}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StarRatingDisplay value={store.overall_rating} count={store.total_ratings} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {store.user_rating !== null ? (
                        <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          <span>{store.user_rating} / 5</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Not rated yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openRatingModal(store)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          store.user_rating !== null
                            ? 'text-slate-900 bg-white border border-slate-300 hover:bg-slate-50'
                            : 'text-white bg-slate-900 hover:bg-slate-800'
                        }`}
                      >
                        {store.user_rating !== null ? 'Modify Rating' : 'Submit Rating'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rating Submission / Modification Modal */}
      {ratingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rate-store-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="rate-store-title" className="text-base font-semibold text-slate-900">
                  {ratingTarget.user_rating !== null ? 'Modify Your Store Rating' : 'Submit Store Rating'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{ratingTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => !submittingRating && setRatingTarget(null)}
                aria-label="Close rating dialog"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
              <p className="text-xs text-slate-600">{ratingTarget.address}</p>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Rating (1 to 5)
                </label>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <StarRatingInput
                    value={selectedRating}
                    onChange={(val) => {
                      setSelectedRating(val);
                      setRatingError(null);
                    }}
                    disabled={submittingRating}
                  />
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {selectedRating > 0 ? `${selectedRating} / 5` : '—'}
                  </span>
                </div>
                {ratingError && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{ratingError}</p>
                )}
              </div>

              {ratingTarget.user_rating !== null && (
                <p className="text-xs text-slate-500">
                  Updating your previous rating ({ratingTarget.user_rating}/5) will modify your existing record without creating a duplicate entry.
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                disabled={submittingRating}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRating}
                disabled={submittingRating}
                className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                {submittingRating
                  ? 'Saving...'
                  : ratingTarget.user_rating !== null
                  ? 'Update Rating'
                  : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
