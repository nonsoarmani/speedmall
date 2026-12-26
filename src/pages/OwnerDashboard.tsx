import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Crown, Eye, Gift, Loader2, MessageCircle, Package, Store, Trash2, Wallet } from 'lucide-react';
import { api, type Product } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { money } from '@/components/ui';

type SellerRow = {
  id: string; display_name: string; city: string | null; seller_verified: boolean; created_at: string;
  paid_until: string | null; paid: boolean; complimentary: boolean;
};
type Overview = {
  totals: { views: number; chats: number; sellers: number; products: number; paying: number };
  sellers: SellerRow[];
  products: Product[];
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export default function OwnerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await api<Overview>('/admin/overview'));
    } catch {
      setData(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user?.is_admin) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  const act = async (fn: () => Promise<unknown>) => {
    await fn().catch(() => undefined);
    await load();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!user?.is_admin || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-slate-600 font-semibold">This page is for SpeedMall admins.</p>
        <Link to="/" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Back to SpeedMall</Link>
      </div>
    );
  }

  const { totals, sellers, products } = data;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
      <header className="bg-slate-900/80 backdrop-blur border-b border-slate-700">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Crown className="w-6 h-6 text-amber-400" />
            <span className="font-extrabold text-lg">Owner Control Room</span>
          </div>
          <Link to="/" className="text-sm font-semibold text-slate-300 hover:text-white">Back to SpeedMall</Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
          {[
            { icon: Wallet, label: 'Sellers with live listings', value: totals.paying, accent: 'text-emerald-400' },
            { icon: MessageCircle, label: 'WhatsApp chats started', value: totals.chats, accent: 'text-green-400' },
            { icon: Eye, label: 'Shelf views', value: totals.views, accent: 'text-sky-400' },
            { icon: Store, label: 'Sellers', value: totals.sellers, accent: 'text-amber-400' },
            { icon: Package, label: 'Products listed', value: totals.products, accent: 'text-rose-400' },
          ].map((s) => (
            <div key={s.label} className="bg-slate-800/60 rounded-2xl p-5 border border-slate-700">
              <s.icon className={`w-6 h-6 ${s.accent} mb-3`} />
              <p className="text-2xl font-extrabold text-white">{s.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        <h2 className="text-lg font-bold text-white mb-4">Sellers</h2>
        <div className="bg-slate-800/60 rounded-2xl border border-slate-700 divide-y divide-slate-700/50 mb-10">
          {sellers.length === 0 && <p className="p-6 text-slate-400 text-sm">No sellers yet.</p>}
          {sellers.map((s) => (
            <div key={s.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Link to={`/seller/${s.id}`} className="text-sm font-semibold text-white hover:underline truncate block">{s.display_name}</Link>
                <p className="text-xs text-slate-400">
                  {s.city ?? 'No city'} · joined {day(s.created_at)} ·{' '}
                  {s.paid ? `${s.complimentary ? 'free period' : 'fee paid'} until ${day(s.paid_until)}` : 'fee not paid'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => act(() => api(`/admin/sellers/${s.id}/comp`, { body: { days: 30 } }))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold bg-slate-700 text-slate-200 hover:bg-slate-600"
                  title="Give 30 free listing days"
                >
                  <Gift className="w-4 h-4" /> +30 free days
                </button>
                <button
                  onClick={() => act(() => api(`/admin/sellers/${s.id}/verify`, { body: { verified: !s.seller_verified } }))}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                    s.seller_verified ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                  }`}
                >
                  <BadgeCheck className="w-4 h-4" /> {s.seller_verified ? 'Verified' : 'Verify'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <h2 className="text-lg font-bold text-white mb-4">Latest listings</h2>
        <div className="bg-slate-800/60 rounded-2xl border border-slate-700 divide-y divide-slate-700/50">
          {products.length === 0 && <p className="p-6 text-slate-400 text-sm">No listings yet.</p>}
          {products.map((p) => (
            <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Link to={`/product/${p.id}`} className="text-sm font-semibold text-white hover:underline truncate block">{p.title}</Link>
                <p className="text-xs text-slate-400">{p.seller?.display_name} · {money(p.price)} (was {money(p.original_price)}){p.is_active ? '' : ' · paused'}</p>
              </div>
              <button
                onClick={() => act(() => api(`/admin/products/${p.id}`, { method: 'DELETE' }))}
                className="w-9 h-9 rounded-full hover:bg-red-500/20 flex items-center justify-center text-slate-400 hover:text-red-400"
                title="Remove listing (moderation)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
