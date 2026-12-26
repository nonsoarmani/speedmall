import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MessageCircle, Search, Footprints } from 'lucide-react';
import { api, trackEvent, type Product } from '@/lib/api';
import { WORLDS } from '@/lib/worlds';
import { AvatarChip, DiscountBadge, percentOff, money } from '@/components/ui';
import ContactSellerModal from '@/components/ContactSellerModal';

// AI-generated shopper names that populate the mall alongside the real user.
const CROWD = [
  { name: 'Chidi', avatar: '😎', pos: 320 },
  { name: 'Amara', avatar: '🤩', pos: 900 },
  { name: 'Tunde', avatar: '🤠', pos: 1500 },
  { name: 'Ngozi', avatar: '😄', pos: 2100 },
  { name: 'Emeka', avatar: '🤓', pos: 2700 },
  { name: 'Fatima', avatar: '🦄', pos: 3300 },
];

const STEP = 260;
const SECTION = 620; // one shelf section of corridor, holding up to 2 products

export default function WorldView() {
  const { worldId } = useParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);

  const world = WORLDS.find((w) => w.id === worldId) ?? WORLDS[0];

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r = await api<{ products: Product[] }>(`/products?world=${encodeURIComponent(world.id)}`);
        setProducts(r.products);
      } catch {
        setProducts([]);
      }
      setLoading(false);
    })();
  }, [world.id]);

  const visible = useMemo(
    () => products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase())),
    [products, search]
  );

  const sections = useMemo(() => {
    const pairs: Product[][] = [];
    for (let i = 0; i < visible.length; i += 2) pairs.push(visible.slice(i, i + 2));
    return pairs;
  }, [visible]);

  const maxPos = Math.max(0, (sections.length - 1) * SECTION);
  const clampedPos = Math.min(pos, maxPos);

  const walk = (dir: 1 | -1) => setPos((p) => Math.max(0, Math.min(maxPos, p + dir * STEP)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); walk(1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); walk(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Track a view once each product reaches eye level while walking.
  const viewedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    visible.forEach((p, i) => {
      const section = Math.floor(i / 2) * SECTION;
      if (Math.abs(section - clampedPos) < STEP * 1.2 && !viewedRef.current.has(p.id)) {
        viewedRef.current.add(p.id);
        trackEvent(p.id, 'view');
      }
    });
  }, [clampedPos, visible]);

  const openProduct = (p: Product) => {
    trackEvent(p.id, 'click');
    setSelected(p);
  };

  const slide = (depth: number) => ({
    transform: `translateX(${-clampedPos * depth}px)`,
    transition: 'transform 0.35s ease-out',
  });

  return (
    <div className="h-screen flex flex-col bg-slate-900 overflow-hidden">
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 bg-slate-900/90 text-white z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold leading-tight">{world.name}</h1>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              <Footprints className="w-3 h-3" /> Use ← → keys or the arrows below to walk
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a deal..."
              className="pl-9 pr-4 py-2 rounded-full bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-400 w-56 outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <AvatarChip />
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-slate-400 font-semibold animate-pulse">Opening the doors...</p>
          </div>
        ) : (
          <>
            {/* Far wall with storefront windows */}
            <div className="absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-amber-100 to-amber-200 overflow-hidden">
              <div className="h-full flex items-end gap-10 px-10 pb-4" style={{ ...slide(0.55), width: 'max-content' }}>
                {Array.from({ length: Math.max(4, sections.length * 2) }).map((_, i) => (
                  <div key={i} className="w-64 h-[80%] rounded-t-2xl bg-gradient-to-b from-sky-100 to-sky-50 border-4 border-white/60 shadow-inner relative shrink-0">
                    <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-orange-200 to-transparent" />
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-extrabold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {['Fresh Farms', 'Mama Ngozi', 'Golden Harvest', 'Deal Depot', "Uncle T's", 'Zobo & Co'][i % 6]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Ceiling lights */}
            <div className="absolute inset-x-0 top-0 h-[46%] overflow-hidden pointer-events-none">
              <div className="relative h-full" style={{ ...slide(0.55), width: 'max-content' }}>
                {Array.from({ length: Math.max(4, sections.length * 2) }).map((_, i) => (
                  <div
                    key={i}
                    className="absolute top-0 w-40 h-3 bg-yellow-100 rounded-full shadow-[0_18px_40px_18px_rgba(254,243,199,0.55)]"
                    style={{ left: i * 300 + 60 }}
                  />
                ))}
              </div>
            </div>

            {/* Floor */}
            <div className="absolute inset-x-0 bottom-0 h-[54%] bg-[repeating-linear-gradient(90deg,#d6d3d1_0px,#d6d3d1_80px,#c7c0ba_80px,#c7c0ba_160px)]" />

            {/* Product shelves at eye level — the aisle */}
            <div
              className="absolute top-[36%] bottom-[18%] left-0 flex items-stretch"
              style={{ ...slide(1), width: `calc(${maxPos + SECTION * 2}px + 100vw)` }}
            >
              {sections.map((pair, k) => (
                <div key={k} className="shrink-0 relative" style={{ width: SECTION }}>
                  <div className="absolute inset-x-6 inset-y-0 flex items-center justify-center gap-5">
                    {pair.map((p) => {
                      const pct = percentOff(p.price, p.original_price);
                      return (
                        <button
                          key={p.id}
                          onClick={() => openProduct(p)}
                          className="group relative w-40 sm:w-52 bg-white rounded-2xl p-3 shadow-xl border-2 border-transparent hover:border-amber-400 hover:-translate-y-2 transition-all"
                        >
                          {pct > 0 && <div className="absolute -top-2 -right-2 z-10"><DiscountBadge percent={pct} /></div>}
                          <div className="h-24 sm:h-28 rounded-xl overflow-hidden bg-slate-100 mb-2">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-3xl">🛍️</div>
                            )}
                          </div>
                          <p className="text-sm font-bold text-slate-900 leading-tight line-clamp-1 text-left">{p.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm font-extrabold text-orange-600">{money(p.price)}</span>
                            <span className="text-xs text-slate-400 line-through">{money(p.original_price)}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 text-left flex items-center gap-1">
                            <MessageCircle className="w-3 h-3" /> {p.seller?.display_name ?? 'Seller'} · tap to chat
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="absolute inset-x-2 bottom-[12%] h-3 bg-amber-800/70 rounded-full shadow-lg" />
                </div>
              ))}
            </div>

            {/* Other shoppers at their corridor positions */}
            {CROWD.map((c) => (
              <div
                key={c.name}
                className="absolute bottom-[8%] flex flex-col items-center pointer-events-none"
                style={{ left: `calc(50vw + ${c.pos - clampedPos * 0.85}px)`, transition: 'left 0.35s ease-out' }}
              >
                <span className="text-3xl opacity-90 select-none">{c.avatar}</span>
                <span className="text-[10px] font-bold text-slate-600 bg-white/80 px-1.5 rounded-full mt-0.5">{c.name}</span>
              </div>
            ))}

            {/* You — fixed at the center of the corridor */}
            <div className="absolute bottom-[6%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
              <span className="text-5xl select-none drop-shadow-2xl">🚶</span>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full mt-0.5 border border-amber-300">You</span>
            </div>
          </>
        )}
      </main>

      {/* Walk controls */}
      <footer className="bg-slate-900/90 px-6 py-4 flex items-center gap-4 z-30">
        <button
          onClick={() => walk(-1)}
          disabled={clampedPos <= 0}
          className="w-14 h-14 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 disabled:opacity-30 transition-all shrink-0"
          aria-label="Walk left"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-300"
            style={{ width: maxPos === 0 ? '100%' : `${(clampedPos / maxPos) * 100}%` }}
          />
        </div>
        <button
          onClick={() => walk(1)}
          disabled={clampedPos >= maxPos}
          className="w-14 h-14 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white flex items-center justify-center hover:opacity-90 disabled:opacity-30 transition-all shadow-lg shrink-0"
          aria-label="Walk right"
        >
          <ChevronRight className="w-7 h-7" />
        </button>
      </footer>

      {visible.length === 0 && !loading && (
        <div className="absolute inset-0 flex items-center justify-center z-40">
          <div className="bg-white/95 rounded-3xl px-8 py-6 text-center shadow-2xl">
            <p className="font-bold text-slate-700">No deals match "{search}"</p>
            <p className="text-sm text-slate-500 mt-1">Sellers are stocking shelves — check back soon.</p>
          </div>
        </div>
      )}
      {selected && <ContactSellerModal product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
