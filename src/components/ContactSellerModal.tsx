import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Loader2, MapPin, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { api, getSessionKey, type Product } from '@/lib/api';
import { buildInterestMessage, buildWhatsAppUrl } from '@/lib/whatsapp';
import { isDifferentCity } from '@/lib/cities';
import { useAuth } from '@/context/AuthContext';
import { SellerBadge, money, percentOff } from '@/components/ui';

type ContactResult = { whatsapp_number: string; title: string; price: number };

function friendlyError(message?: string): string {
  if (!message) return 'Could not open the chat. Please try again.';
  if (message.includes('sign in')) return 'Please sign in first.';
  if (message.includes('too many')) return 'You have contacted a lot of sellers in a short time. Try again in a little while.';
  if (message.includes('own listing')) return 'This is your own listing.';
  if (message.includes('unavailable')) return 'This listing is no longer available.';
  return 'Could not open the chat. Please try again.';
}

/**
 * The Shield Pay reminder every buyer sees before landing in a seller's WhatsApp DM.
 * SpeedMall never handles money: the buyer and seller agree everything in the chat.
 */
export default function ContactSellerModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { user, profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHow, setShowHow] = useState(false);

  const sellerCity = product.seller?.city ?? null;
  const outside = isDifferentCity(profile?.city, sellerCity);
  const pct = percentOff(product.price, product.original_price);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const goToWhatsApp = async () => {
    setBusy(true);
    setError(null);
    // Open the tab synchronously so phone browsers do not block it as a popup.
    const tab = window.open('', '_blank');
    let c: ContactResult;
    try {
      c = await api<ContactResult>(`/products/${product.id}/contact`, { body: { sessionKey: getSessionKey() } });
    } catch (err) {
      tab?.close();
      setError(friendlyError(err instanceof Error ? err.message : undefined));
      setBusy(false);
      return;
    }
    const link = `${window.location.origin}/product/${product.id}`;
    const url = buildWhatsAppUrl(c.whatsapp_number, buildInterestMessage({ title: c.title, price: Number(c.price), link }));
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.assign(url);
    }
    setBusy(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center sm:px-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Before you chat with the seller"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto animate-fade-up"
      >
        <div className="flex items-start gap-3 p-5 pb-3">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
            {product.image_url ? (
              <img src={product.image_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl">🛍️</div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-slate-900 leading-tight line-clamp-2">{product.title}</p>
            <p className="mt-0.5">
              <span className="font-extrabold text-orange-600">{money(product.price)}</span>
              {pct > 0 && <span className="ml-2 text-xs font-bold text-red-500">-{pct}%</span>}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
              <span>{product.seller?.display_name ?? 'Seller'}</span>
              {sellerCity && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" /> {sellerCity}
                </span>
              )}
              <SellerBadge verified={product.seller?.seller_verified} />
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center shrink-0">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="px-5 pb-5">
          <div
            className={`rounded-2xl p-4 border-2 ${
              outside ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <ShieldCheck className={`w-7 h-7 shrink-0 ${outside ? 'text-amber-600' : 'text-emerald-600'}`} />
              <div>
                <p className="font-extrabold text-slate-900 leading-snug">
                  {outside
                    ? `This seller is in ${sellerCity}, outside your city. Please pay with OPay Shield Pay.`
                    : 'Protect your money with OPay Shield Pay'}
                </p>
                <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                  {outside
                    ? "Don't send money straight to someone you haven't met. With Shield Pay, OPay holds your payment until you confirm you got your item."
                    : 'Buying from another city? Use Shield Pay so OPay holds your payment until you confirm delivery. In the same city? Meet in a public place and check the item before you pay.'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowHow((v) => !v)}
              className="mt-3 flex items-center gap-1 text-sm font-bold text-slate-800 hover:underline"
              aria-expanded={showHow}
            >
              How does Shield Pay work?
              <ChevronDown className={`w-4 h-4 transition-transform ${showHow ? 'rotate-180' : ''}`} />
            </button>
            {showHow && (
              <div className="mt-2 text-sm text-slate-700 space-y-2">
                <ol className="list-decimal pl-5 space-y-1">
                  <li>Agree the item, price and delivery with the seller on WhatsApp.</li>
                  <li>Pay with Shield Pay in the OPay app. You and the seller both need OPay accounts.</li>
                  <li>OPay holds the money while the seller delivers.</li>
                  <li>You confirm you received the item, then OPay releases the money to the seller.</li>
                </ol>
                <p className="text-xs text-slate-500">
                  Check the OPay app for current fees and dispute rules. SpeedMall is not affiliated with OPay and never handles your money.
                </p>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500 mt-3 text-center">
            We will open WhatsApp with a message telling the seller you are interested.
          </p>

          {error && <p className="mt-3 text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}

          {user ? (
            <button
              onClick={goToWhatsApp}
              disabled={busy}
              className="mt-3 w-full py-4 rounded-2xl bg-[#25D366] hover:bg-[#1fba59] text-white font-extrabold text-lg flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <MessageCircle className="w-5 h-5" />}
              Continue to WhatsApp
            </button>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link to="/signin" className="py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-center">
                Sign in to chat
              </Link>
              <Link to="/signup" className="py-3.5 rounded-2xl border-2 border-slate-300 text-slate-700 font-bold text-center">
                Create account
              </Link>
            </div>
          )}
          <Link to="/safety" className="block text-center text-xs font-semibold text-slate-500 hover:text-slate-800 mt-3 underline">
            More safety tips
          </Link>
        </div>
      </div>
    </div>
  );
}
