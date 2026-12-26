import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, MapPin, MessageCircle, MousePointerClick, Package, Store } from 'lucide-react';
import { api, trackEvent, type Product, type SellerSummary } from '@/lib/api';
import { AvatarChip, DiscountBadge, Logo, SellerBadge, percentOff, money } from '@/components/ui';
import ContactSellerModal from '@/components/ContactSellerModal';

type Stats = { views: number; clicks: number; chats: number };
type Seller = SellerSummary & { id: string; created_at: string };

export default function SellerProfile() {
  const { sellerId } = useParams();
  const [seller, setSeller] = useState<Seller | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats>({ views: 0, clicks: 0, chats: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Product | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await api<{ seller: Seller; products: Product[]; stats: Stats }>(`/sellers/${sellerId}`);
        setSeller(r.seller);
        setProducts(r.products);
        setStats(r.stats);
      } catch {
        setSeller(null);
      }
      setLoading(false);
    })();
  }, [sellerId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500 font-semibold animate-pulse">Loading shop...</p>
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-600 font-semibold">This seller could not be found.</p>
        <Link to="/" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Back to SpeedMall</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <AvatarChip />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-200">
            <Store className="w-10 h-10 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-extrabold text-slate-900 truncate">{seller.display_name}</h1>
            <p className="text-slate-500 text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
              <SellerBadge verified={seller.seller_verified} />
              {seller.city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {seller.city}</span>}
              <span>Joined {new Date(seller.created_at).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}</span>
            </p>
          </div>
          <Link to="/world/grocery" className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 text-white font-bold text-sm hover:gap-3 transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to the aisles
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { icon: Eye, label: 'Shelf views', value: stats.views },
            { icon: MousePointerClick, label: 'Clicks', value: stats.clicks },
            { icon: MessageCircle, label: 'Chats started', value: stats.chats },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center">
              <s.icon className="w-5 h-5 text-orange-500 mx-auto mb-2" />
              <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>

        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-slate-400" /> On {seller.display_name}'s shelf
        </h2>
        {products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <p className="font-semibold text-slate-600">Nothing on the shelf right now.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((p) => {
              const pct = percentOff(p.price, p.original_price);
              return (
                <button
                  key={p.id}
                  onClick={() => { trackEvent(p.id, 'click'); setSelected(p); }}
                  className="group text-left bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:border-orange-300 hover:shadow-md transition-all relative"
                >
                  {pct > 0 && <div className="absolute top-3 right-3 z-10"><DiscountBadge percent={pct} /></div>}
                  <div className="h-36 rounded-xl overflow-hidden bg-slate-100 mb-3">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}
                  </div>
                  <p className="font-bold text-slate-900 leading-tight line-clamp-1">{p.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-lg font-extrabold text-orange-600">{money(p.price)}</span>
                    <span className="text-sm text-slate-400 line-through">{money(p.original_price)}</span>
                  </div>
                  <p className="text-xs font-semibold text-emerald-700 mt-2 flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> Tap to chat on WhatsApp</p>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {selected && <ContactSellerModal product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
