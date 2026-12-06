import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  Plus,
  Search,
  Store as StoreIcon,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { NavItem } from '../layouts/DashboardLayout';
import { adminApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { AdminDashboardStats, Store, User } from '../types';
import { formatRoleLabel } from '../utils/validation';
import {
  exportStoresToCsv,
  exportStoresToPdf,
  exportUsersToCsv,
  exportUsersToPdf,
} from '../utils/exportReports';
import { SortableHeader } from '../components/SortableHeader';
import { StarRatingDisplay } from '../components/StarRating';
import { AddUserModal } from '../components/admin/AddUserModal';
import { AddStoreModal } from '../components/admin/AddStoreModal';
import { UserDetailsModal } from '../components/admin/UserDetailsModal';

type AdminView = 'overview' | 'users' | 'stores';

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Stores', to: '/admin/stores', icon: StoreIcon },
];

export function AdminDashboardPage({ view = 'overview' }: { view?: AdminView }) {
  const { showToast } = useToast();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [stores, setStores] = useState<Store[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storesError, setStoresError] = useState<string | null>(null);

  // User filters & sorting
  const [userSearch, setUserSearch] = useState('');
  const [userNameFilter, setUserNameFilter] = useState('');
  const [userEmailFilter, setUserEmailFilter] = useState('');
  const [userAddressFilter, setUserAddressFilter] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSortBy, setUserSortBy] = useState('created_at');
  const [userSortOrder, setUserSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Store filters & sorting
  const [storeSearch, setStoreSearch] = useState('');
  const [storeNameFilter, setStoreNameFilter] = useState('');
  const [storeEmailFilter, setStoreEmailFilter] = useState('');
  const [storeAddressFilter, setStoreAddressFilter] = useState('');
  const [storeSortBy, setStoreSortBy] = useState('created_at');
  const [storeSortOrder, setStoreSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Modals
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await adminApi.getDashboard();
      setStats(data);
    } catch {
      // Handled gracefully in UI
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params: Record<string, string> = {
        sortBy: userSortBy,
        sortOrder: userSortOrder,
      };
      if (userSearch.trim()) params.search = userSearch.trim();
      if (userNameFilter.trim()) params.name = userNameFilter.trim();
      if (userEmailFilter.trim()) params.email = userEmailFilter.trim();
      if (userAddressFilter.trim()) params.address = userAddressFilter.trim();
      if (userRoleFilter) params.role = userRoleFilter;

      const list = await adminApi.getUsers(params);
      setUsers(list);
    } catch (error) {
      setUsersError(extractApiError(error, 'Failed to load users.'));
    } finally {
      setUsersLoading(false);
    }
  }, [
    userSearch,
    userNameFilter,
    userEmailFilter,
    userAddressFilter,
    userRoleFilter,
    userSortBy,
    userSortOrder,
  ]);

  const fetchStores = useCallback(async () => {
    setStoresLoading(true);
    setStoresError(null);
    try {
      const params: Record<string, string> = {
        sortBy: storeSortBy,
        sortOrder: storeSortOrder,
      };
      if (storeSearch.trim()) params.search = storeSearch.trim();
      if (storeNameFilter.trim()) params.name = storeNameFilter.trim();
      if (storeEmailFilter.trim()) params.email = storeEmailFilter.trim();
      if (storeAddressFilter.trim()) params.address = storeAddressFilter.trim();

      const list = await adminApi.getStores(params);
      setStores(list);
    } catch (error) {
      setStoresError(extractApiError(error, 'Failed to load stores.'));
    } finally {
      setStoresLoading(false);
    }
  }, [
    storeSearch,
    storeNameFilter,
    storeEmailFilter,
    storeAddressFilter,
    storeSortBy,
    storeSortOrder,
  ]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (view === 'overview' || view === 'users') {
      fetchUsers();
    }
  }, [view, fetchUsers]);

  useEffect(() => {
    if (view === 'overview' || view === 'stores') {
      fetchStores();
    }
  }, [view, fetchStores]);

  const handleUserSort = (field: string) => {
    if (userSortBy === field) {
      setUserSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setUserSortBy(field);
      setUserSortOrder('ASC');
    }
  };

  const handleStoreSort = (field: string) => {
    if (storeSortBy === field) {
      setStoreSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setStoreSortBy(field);
      setStoreSortOrder('ASC');
    }
  };

  const clearUserFilters = () => {
    setUserSearch('');
    setUserNameFilter('');
    setUserEmailFilter('');
    setUserAddressFilter('');
    setUserRoleFilter('');
  };

  const clearStoreFilters = () => {
    setStoreSearch('');
    setStoreNameFilter('');
    setStoreEmailFilter('');
    setStoreAddressFilter('');
  };

  const handleExportUsersCsv = () => {
    if (users.length === 0) return;
    exportUsersToCsv(users);
    showToast(`Exported ${users.length} user records to CSV.`, 'success');
  };

  const handleExportUsersPdf = () => {
    if (users.length === 0) return;
    const activeFilters = [
      userRoleFilter ? `Role: ${formatRoleLabel(userRoleFilter)}` : null,
      userSearch.trim() ? `Search: "${userSearch.trim()}"` : null,
      userNameFilter.trim() ? `Name: "${userNameFilter.trim()}"` : null,
      userEmailFilter.trim() ? `Email: "${userEmailFilter.trim()}"` : null,
      userAddressFilter.trim() ? `Address: "${userAddressFilter.trim()}"` : null,
    ].filter(Boolean);
    exportUsersToPdf(
      users,
      activeFilters.length > 0 ? `Filters: ${activeFilters.join(' | ')}` : ''
    );
    showToast(`Generated PDF report for ${users.length} user records.`, 'success');
  };

  const handleExportStoresCsv = () => {
    if (stores.length === 0) return;
    exportStoresToCsv(stores);
    showToast(`Exported ${stores.length} store records to CSV.`, 'success');
  };

  const handleExportStoresPdf = () => {
    if (stores.length === 0) return;
    const activeFilters = [
      storeSearch.trim() ? `Search: "${storeSearch.trim()}"` : null,
      storeNameFilter.trim() ? `Name: "${storeNameFilter.trim()}"` : null,
      storeEmailFilter.trim() ? `Email: "${storeEmailFilter.trim()}"` : null,
      storeAddressFilter.trim() ? `Address: "${storeAddressFilter.trim()}"` : null,
    ].filter(Boolean);
    exportStoresToPdf(
      stores,
      activeFilters.length > 0 ? `Filters: ${activeFilters.join(' | ')}` : ''
    );
    showToast(`Generated PDF report for ${stores.length} store records.`, 'success');
  };

  const pageMeta =
    view === 'users'
      ? {
          breadcrumb: 'Administration / Users',
          title: 'User Management',
          subtitle: 'Create system accounts, filter by role or address, and inspect store owner performance.',
        }
      : view === 'stores'
      ? {
          breadcrumb: 'Administration / Stores',
          title: 'Store Management',
          subtitle: 'Register storefronts, assign store owners, and monitor live SQL average ratings.',
        }
      : {
          breadcrumb: 'Administration / Overview',
          title: 'System Administrator Dashboard',
          subtitle: 'Platform-wide user accounts, registered storefronts, and dynamic rating metrics.',
        };

  const headerAction = (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={() => setAddUserOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add User</span>
      </button>
      <button
        type="button"
        onClick={() => setAddStoreOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add Store</span>
      </button>
    </div>
  );

  const usersSection = (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Registered Users</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any user row to view full profile details{view === 'overview' ? ' · ' : ''}
              {view === 'overview' && (
                <Link to="/admin/users" className="text-blue-700 font-medium hover:underline">
                  Open full directory
                </Link>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {/* Role segmented filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[
                { value: '', label: 'All Roles' },
                { value: 'admin', label: 'Admins' },
                { value: 'store_owner', label: 'Store Owners' },
                { value: 'user', label: 'Normal Users' },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setUserRoleFilter(tab.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    userRoleFilter === tab.value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportUsersCsv}
                disabled={usersLoading || users.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportUsersPdf}
                disabled={usersLoading || users.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Multi-field filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Quick search..."
              aria-label="Quick search users"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <input
            type="text"
            value={userNameFilter}
            onChange={(e) => setUserNameFilter(e.target.value)}
            placeholder="Filter by name..."
            aria-label="Filter users by name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            type="text"
            value={userEmailFilter}
            onChange={(e) => setUserEmailFilter(e.target.value)}
            placeholder="Filter by email..."
            aria-label="Filter users by email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={userAddressFilter}
              onChange={(e) => setUserAddressFilter(e.target.value)}
              placeholder="Filter by address..."
              aria-label="Filter users by address"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {(userSearch || userNameFilter || userEmailFilter || userAddressFilter || userRoleFilter) && (
              <button
                type="button"
                onClick={clearUserFilters}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {usersError && (
        <div className="m-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{usersError}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead>
            <tr>
              <SortableHeader
                label="Name"
                field="name"
                currentSortBy={userSortBy}
                currentSortOrder={userSortOrder}
                onSort={handleUserSort}
              />
              <SortableHeader
                label="Email"
                field="email"
                currentSortBy={userSortBy}
                currentSortOrder={userSortOrder}
                onSort={handleUserSort}
              />
              <SortableHeader
                label="Address"
                field="address"
                currentSortBy={userSortBy}
                currentSortOrder={userSortOrder}
                onSort={handleUserSort}
              />
              <SortableHeader
                label="Role"
                field="role"
                currentSortBy={userSortBy}
                currentSortOrder={userSortOrder}
                onSort={handleUserSort}
              />
              <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 border-b border-slate-200 bg-slate-50/70">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {usersLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3.5" colSpan={5}>
                    <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                  No users match your current filters.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => setSelectedUserId(u.id)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{u.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{u.email}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">{u.address}</td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {formatRoleLabel(u.role)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUserId(u.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const storesSection = (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Registered Stores</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Overall ratings are calculated dynamically via SQL aggregation
              {view === 'overview' && (
                <>
                  {' · '}
                  <Link to="/admin/stores" className="text-blue-700 font-medium hover:underline">
                    Open full store list
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleExportStoresCsv}
              disabled={storesLoading || stores.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportStoresPdf}
              disabled={storesLoading || stores.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={storeSearch}
              onChange={(e) => setStoreSearch(e.target.value)}
              placeholder="Quick search..."
              aria-label="Quick search stores"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <input
            type="text"
            value={storeNameFilter}
            onChange={(e) => setStoreNameFilter(e.target.value)}
            placeholder="Filter by store name..."
            aria-label="Filter stores by name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            type="text"
            value={storeEmailFilter}
            onChange={(e) => setStoreEmailFilter(e.target.value)}
            placeholder="Filter by store email..."
            aria-label="Filter stores by email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={storeAddressFilter}
              onChange={(e) => setStoreAddressFilter(e.target.value)}
              placeholder="Filter by address..."
              aria-label="Filter stores by address"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {(storeSearch || storeNameFilter || storeEmailFilter || storeAddressFilter) && (
              <button
                type="button"
                onClick={clearStoreFilters}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {storesError && (
        <div className="m-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{storesError}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead>
            <tr>
              <SortableHeader
                label="Store Name"
                field="name"
                currentSortBy={storeSortBy}
                currentSortOrder={storeSortOrder}
                onSort={handleStoreSort}
              />
              <SortableHeader
                label="Email"
                field="email"
                currentSortBy={storeSortBy}
                currentSortOrder={storeSortOrder}
                onSort={handleStoreSort}
              />
              <SortableHeader
                label="Address"
                field="address"
                currentSortBy={storeSortBy}
                currentSortOrder={storeSortOrder}
                onSort={handleStoreSort}
              />
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 border-b border-slate-200 bg-slate-50/70">
                Store Owner
              </th>
              <SortableHeader
                label="Overall Rating"
                field="overall_rating"
                currentSortBy={storeSortBy}
                currentSortOrder={storeSortOrder}
                onSort={handleStoreSort}
                align="right"
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {storesLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3.5" colSpan={5}>
                    <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : stores.length === 0 ? (
              <tr>
                <td className="px-4 py-10 text-center text-sm text-slate-500" colSpan={5}>
                  No stores match your current filters.
                </td>
              </tr>
            ) : (
              stores.map((store) => (
                <tr key={store.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {store.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {store.email}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                    {store.address}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                    {store.owner_name || <span className="text-slate-400">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <StarRatingDisplay value={store.overall_rating} count={store.total_ratings} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <DashboardLayout
      breadcrumb={pageMeta.breadcrumb}
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      navItems={ADMIN_NAV}
      headerAction={headerAction}
    >
      {/* KPI Overview Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 mb-8">
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Total Users</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {statsLoading ? '—' : stats?.totalUsers ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {stats
              ? `${stats.roleBreakdown.admin} admins · ${stats.roleBreakdown.store_owner} owners · ${stats.roleBreakdown.user} users`
              : 'Loading breakdown'}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Total Stores</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {statsLoading ? '—' : stats?.totalStores ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Registered storefronts with owner assignments</p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500">Submitted Ratings</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {statsLoading ? '—' : stats?.totalRatings ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Verified 1–5 ratings aggregated in SQL</p>
        </div>
      </section>

      <div className="space-y-8">
        {(view === 'overview' || view === 'users') && usersSection}
        {(view === 'overview' || view === 'stores') && storesSection}
      </div>

      <AddUserModal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        onCreated={() => {
          fetchStats();
          fetchUsers();
        }}
      />

      <AddStoreModal
        open={addStoreOpen}
        onClose={() => setAddStoreOpen(false)}
        onCreated={() => {
          fetchStats();
          fetchStores();
        }}
      />

      <UserDetailsModal
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />
    </DashboardLayout>
  );
}
