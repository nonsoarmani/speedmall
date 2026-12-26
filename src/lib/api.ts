export type User = {
  id: string;
  email: string;
  role: 'shopper' | 'seller';
  display_name: string;
  avatar: string;
  gender: 'male' | 'female' | null;
  interests: string[];
  city: string | null;
  assigned_world: string | null;
  is_admin: boolean;
  seller_verified: boolean;
  onboarded: boolean;
  created_at: string;
};

export type SellerSummary = { display_name: string; avatar: string; city: string | null; seller_verified: boolean };

export type Product = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  world: string;
  price: number;
  original_price: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  created_at: string;
  seller?: SellerSummary | null;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown; raw?: Blob };

/** Calls the SpeedMall backend (Cloudflare Pages Functions). Cookies are sent automatically. */
export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (opts.raw) {
    body = opts.raw;
    headers['Content-Type'] = opts.raw.type || 'image/jpeg';
  } else if (opts.body !== undefined) {
    body = JSON.stringify(opts.body);
    headers['Content-Type'] = 'application/json';
  }
  const method = opts.method ?? (body !== undefined ? 'POST' : 'GET');
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers, body, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'No connection. Check your internet and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'Something went wrong. Please try again.');
  return data as T;
}

let memoryKey: string | null = null;

/** Random per-browser id, used only so the same person is not counted twice as a viewer. */
export function getSessionKey(): string {
  const make = () => crypto.randomUUID().replace(/-/g, '');
  try {
    let key = localStorage.getItem('sm_browser');
    if (!key) {
      key = make();
      localStorage.setItem('sm_browser', key);
    }
    return key;
  } catch {
    memoryKey ??= make();
    return memoryKey;
  }
}

/** Fire-and-forget analytics. The server de-duplicates and ignores the seller's own visits. */
export function trackEvent(productId: string, type: 'view' | 'click'): void {
  api('/events', { body: { productId, type, sessionKey: getSessionKey() } }).catch(() => undefined);
}
