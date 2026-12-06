import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, LayoutDashboard, Search, Star } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { NavItem } from '../layouts/DashboardLayout';
import { extractApiError, ownerApi } from '../services/api';
import type { OwnerDashboardPayload } from '../types';
import { SortableHeader } from '../components/SortableHeader';
import { StarRatingDisplay } from '../components/StarRating';

const OWNER_NAV: NavItem[] = [
  { label: 'Store Analytics', to: '/owner', icon: LayoutDashboard },
];

export function OwnerDashboardPage() {
  const [payload, setPayload] = useState<OwnerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        sortBy,
        sortOrder,
      };
      if (selectedStoreId) params.storeId = selectedStoreId;
      if (search.trim()) params.search = search.trim();

      const data = await ownerApi.getDashboard(params);
      setPayload(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load store analytics.'));
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, search, sortBy, sortOrder]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
  };

  const stores = payload?.stores || [];
  const ratings = payload?.ratings || [];

  return (
    <DashboardLayout
      breadcrumb="Store Owner / Analytics"
      title="Store Owner Dashboard"
      subtitle="Monitor average rating performance and inspect customer ratings submitted for your storefront."
      navItems={OWNER_NAV}
    >
      {/* Store Selector Tabs when owner manages multiple stores */}
      {stores.length > 1 && (
        <div className="mb-6 flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSelectedStoreId('')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedStoreId === ''
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All My Stores ({stores.length})
          </button>
          {stores.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedStoreId(String(s.id))}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedStoreId === String(s.id)
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Owner KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 mb-8">
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Average Store Rating</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {loading ? '—' : (payload?.averageRating ?? 0).toFixed(2)}
            </span>
            {!loading && payload && (
              <StarRatingDisplay value={payload.averageRating} size="md" />
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Dynamically computed across all received ratings</p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Total Ratings Received</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {loading ? '—' : payload?.totalRatings ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Verified customer submissions (1–5 scale)</p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Assigned Storefronts</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {loading ? '—' : stores.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 truncate">
            {stores.length === 1 ? stores[0].name : 'Managed under your owner account'}
          </p>
        </div>
      </section>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Customer Ratings Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Customer Rating Submissions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Users who have submitted ratings for your store
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name or email..."
              aria-label="Search customer ratings"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr>
                <SortableHeader
                  label="User Name"
                  field="user_name"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="User Email"
                  field="user_email"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                />
                {stores.length > 1 && (
                  <SortableHeader
                    label="Store"
                    field="store_name"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                )}
                <SortableHeader
                  label="Submitted Rating"
                  field="rating"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                  align="right"
                />
                <SortableHeader
                  label="Last Updated"
                  field="updated_at"
                  currentSortBy={sortBy}
                  currentSortOrder={sortOrder}
                  onSort={handleSort}
                  align="right"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-4" colSpan={stores.length > 1 ? 5 : 4}>
                      <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : ratings.length === 0 ? (
                <tr>
                  <td
                    className="px-4 py-12 text-center text-sm text-slate-500"
                    colSpan={stores.length > 1 ? 5 : 4}
                  >
                    {stores.length === 0
                      ? 'No storefront is currently assigned to your Store Owner account.'
                      : 'No customer ratings have been submitted yet.'}
                  </td>
                </tr>
              ) : (
                ratings.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {item.user_name}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {item.user_email}
                    </td>
                    {stores.length > 1 && (
                      <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                        {item.store_name}
                      </td>
                    )}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        <span>{item.rating} / 5</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(item.updated_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
}
