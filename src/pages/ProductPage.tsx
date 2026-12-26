import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, MapPin, MessageCircle, ShieldCheck, Store } from 'lucide-react';
import { api, trackEvent, type Product } from '@/lib/api';
import { DiscountBadge, Logo, SellerBadge, percentOff, money } from '@/components/ui';
import ContactSellerModal from '@/components/ContactSellerModal';

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await api<{ product: Product }>(`/products/${id}`);
        setProduct(r.product);
        trackEvent(r.product.id, 'view');
      } catch {
        setProduct(null);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-600 font-semibold">This product is no longer on the shelf.</p>
        <Link to="/" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Back to SpeedMall</Link>
      </div>
    );
  }

  const pct = percentOff(product.price, product.original_price);
  const soldOut = !product.is_active;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 grid md:grid-cols-2 gap-10">
        <div className="rounded-3xl overflow-hidden bg-white shadow-lg border border-slate-100 relative">
          {pct > 0 && (
            <div className="absolute top-4 left-4 z-10">
              <DiscountBadge percent={pct} />
            </div>
          )}
          {product.image_url ? (
            <img src={product.image_url} alt={product.title} className="w-full aspect-[4/3] object-cover" />
          ) : (
            <div className="w-full aspect-[4/3] flex items-center justify-center text-7xl bg-slate-100">🛍️</div>
          )}
        </div>

        <div>
          <Link to={`/seller/${product.seller_id}`} className="text-sm font-semibold text-slate-500 hover:text-slate-800 mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5"><Store className="w-4 h-4" /> {product.seller?.display_name ?? 'SpeedMall Seller'}</span>
            {product.seller?.city && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {product.seller.city}</span>}
            <SellerBadge verified={product.seller?.seller_verified} />
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 mb-4 leading-tight">{product.title}</h1>
          <div className="flex items-end gap-3 mb-2">
            <span className="text-4xl font-extrabold text-orange-600">{money(product.price)}</span>
            <span className="text-lg text-slate-400 line-through mb-1">{money(product.original_price)}</span>
            {pct > 0 && <span className="mb-1.5 px-2 py-0.5 rounded-full bg-red-100 text-red-600 text-sm font-bold">Save {pct}%</span>}
          </div>
          {product.description && <p className="text-slate-600 leading-relaxed mb-6">{product.description}</p>}

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 mb-6 flex gap-3">
            <ShieldCheck className="w-6 h-6 text-amber-600 shrink-0" />
            <p className="text-sm text-slate-700 leading-relaxed">
              Buying from another city? Pay with <strong>OPay Shield Pay</strong> so your money is held until you confirm delivery.
            </p>
          </div>

          {soldOut ? (
            <div className="rounded-2xl bg-slate-100 text-slate-600 font-bold text-center py-4">The seller marked this as sold out.</div>
          ) : (
            <button
              onClick={() => setContactOpen(true)}
              className="w-full py-4 rounded-2xl bg-[#25D366] hover:bg-[#1fba59] text-white font-extrabold text-lg flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-5 h-5" /> Chat with seller on WhatsApp
            </button>
          )}
          <p className="text-xs text-slate-400 mt-3 text-center">
            You agree the final price, delivery and payment with the seller. SpeedMall does not handle payments.
          </p>
        </div>
      </main>

      {contactOpen && <ContactSellerModal product={product} onClose={() => setContactOpen(false)} />}
    </div>
  );
}
