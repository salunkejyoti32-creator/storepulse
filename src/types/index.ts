export type UserRole = 'admin' | 'user' | 'store_owner';

export interface User {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Store {
  id: number;
  name: string;
  email: string;
  address: string;
  owner_id: number | null;
  owner_name: string | null;
  owner_email: string | null;
  overall_rating: number;
  total_ratings: number;
  user_rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface StoreRatingDetail {
  id: number;
  store_id: number;
  store_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
  roleBreakdown: {
    admin: number;
    user: number;
    store_owner: number;
  };
}

export interface UserDetailsPayload {
  user: User;
  stores?: Store[];
  submittedRatings?: StoreRatingDetail[];
}

export interface OwnerOption {
  id: number;
  name: string;
  email: string;
}

export interface OwnerDashboardPayload {
  stores: Store[];
  averageRating: number;
  totalRatings: number;
  ratings: StoreRatingDetail[];
}

export interface FieldError {
  field: string;
  message: string;
}
