export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  /** Paystack secret key (set as a secret, never in the repo). */
  PAYSTACK_SECRET_KEY?: string;
  /** Plan code of the ₦2,500 monthly listing-fee plan, e.g. PLN_xxxxxxxx. */
  PAYSTACK_PLAN_CODE?: string;
  /** Override only in tests. */
  PAYSTACK_API_BASE?: string;
  /** "false" makes every listing visible without a subscription (useful while seeding sellers). */
  REQUIRE_SUBSCRIPTION?: string;
}

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  role: 'shopper' | 'seller';
  role_locked: number;
  display_name: string;
  avatar: string;
  gender: 'male' | 'female' | null;
  interests: string;
  city: string | null;
  assigned_world: string | null;
  is_admin: number;
  seller_verified: number;
  terms_version: string | null;
  terms_accepted_at: number | null;
  created_at: number;
};

export type AppEnv = { Bindings: Env; Variables: { user: UserRow | null } };
