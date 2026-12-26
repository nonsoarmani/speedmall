import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye, MousePointerClick, MessageCircle, Plus, LogOut, Package, X, Loader2, Trash2,
  ImagePlus, BadgeCheck, Pencil, PauseCircle, PlayCircle, CreditCard, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { api, type Product } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Logo, percentOff, money } from '@/components/ui';
import { formatLocalNumber, normalizeNigerianNumber } from '@/lib/whatsapp';
import { resizeImage } from '@/lib/images';

type Counts = Record<string, { view: number; click: number; whatsapp: number }>;
type Billing = {
  state: 'none' | 'active' | 'ending' | 'problem';
  paid: boolean;
  paid_until: string | null;
  can_manage: boolean;
  complimentary: boolean;
  required: boolean;
  price: number;
};
type Dashboard = {
  products: Product[];
  counts: { pid: string; etype: 'view' | 'click' | 'whatsapp'; total: number }[];
  whatsapp_number: string | null;
  seller_verified: boolean;
  billing: Billing;
};

const EMPTY_FORM = { title: '', description: '', price: '', original_price: '', stock: '10' };
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

function BillingCard({ billing, onSubscribe, onManage, busy, note }: { billing: Billing; onSubscribe: () => void; onManage: () => void; busy: boolean; note: string | null }) {
  const btn = 'inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm disabled:opacity-60';
  let tone = 'bg-amber-50 border-amber-200';
  let icon = <CreditCard className="w-6 h-6 text-amber-600 shrink-0" />;
  let title = '';
  let body = '';
  let action: React.ReactNode = null;

  if (!billing.required) {
    tone = 'bg-slate-50 border-slate-200';
    title = 'Listing fee waived for now';
    body = 'Your listings are live. A monthly listing fee may apply later.';
  } else if (billing.state === 'active') {
    tone = 'bg-emerald-50 border-emerald-200';
    icon = <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />;
    title = billing.complimentary ? 'Free listing period' : 'Listing fee paid';
    body = `Your listings are live until ${fmtDate(billing.paid_until)}.${billing.complimentary ? '' : ' It renews automatically each month.'}`;
    if (billing.can_manage) action = <button onClick={onManage} disabled={busy} className={`${btn} bg-white border border-slate-300 text-slate-700`}>Manage billing</button>;
  } else if (billing.state === 'ending') {
    tone = 'bg-slate-50 border-slate-200';
    icon = <CheckCircle2 className="w-6 h-6 text-slate-500 shrink-0" />;
    title = 'Subscription cancelled';
    body = `Your listings stay live until ${fmtDate(billing.paid_until)}. You can subscribe again after that date.`;
    if (billing.can_manage) action = <button onClick={onManage} disabled={busy} className={`${btn} bg-white border border-slate-300 text-slate-700`}>Manage billing</button>;
  } else if (billing.state === 'problem') {
    tone = 'bg-red-50 border-red-200';
    icon = <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />;
    title = 'Your last payment did not go through';
    body = 'Your listings are hidden from buyers. Update your payment method to bring them back.';
    action = <button onClick={onManage} disabled={busy} className={`${btn} bg-red-600 text-white`}>Update payment method</button>;
  } else {
    title = `Subscribe to put your listings live: ₦${billing.price.toLocaleString('en-NG')} per month`;
    body = 'You can add products now, but buyers only see them while your listing fee is paid. Pay by card or direct debit through Paystack. Cancel anytime.';
    action = <button onClick={onSubscribe} disabled={busy} className={`${btn} bg-slate-900 text-white`}>{busy && <Loader2 className="w-4 h-4 animate-spin" />} Subscribe ₦{billing.price.toLocaleString('en-NG')}/month</button>;
  }

  return (
    <div className={`rounded-2xl border p-5 mb-6 flex flex-wrap items-center gap-4 ${tone}`}>
      {icon}
      <div className="flex-1 min-w-[220px]">
        <p className="font-bold text-slate-900">{title}</p>
        <p className="text-sm text-slate-600 mt-0.5">{body}</p>
        {note && <p className="text-sm font-semibold text-slate-800 mt-1">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export default function SellerDashboard() {
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [editingNumber, setEditingNumber] = useState(false);
  const [numberInput, setNumberInput] = useState('');
  const [numberError, setNumberError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingNote, setBillingNote] = useState<string | null>(null);
  const verifiedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      setDash(await api<Dashboard>('/seller/dashboard'));
    } catch {
      setDash(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user?.role === 'seller') void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  // Back from Paystack: confirm the payment so listings go live immediately.
  useEffect(() => {
    const ref = params.get('reference') ?? params.get('trxref');
    if (!ref || verifiedRef.current || user?.role !== 'seller') return;
    verifiedRef.current = true;
    (async () => {
      try {
        await api(`/billing/verify?reference=${encodeURIComponent(ref)}`);
        setBillingNote('Payment confirmed. Your listings are live.');
      } catch (err) {
        setBillingNote(err instanceof Error ? err.message : 'We could not confirm the payment yet. Refresh in a minute.');
      }
      setParams({}, { replace: true });
      await load();
    })();
  }, [params, user, load, setParams]);

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const counts: Counts = useMemo(() => {
    const c: Counts = {};
    dash?.counts.forEach((r) => {
      c[r.pid] ??= { view: 0, click: 0, whatsapp: 0 };
      c[r.pid][r.etype] = Number(r.total);
    });
    return c;
  }, [dash]);

  const totals = useMemo(() => {
    const t = { view: 0, click: 0, whatsapp: 0 };
    Object.values(counts).forEach((c) => { t.view += c.view; t.click += c.click; t.whatsapp += c.whatsapp; });
    return t;
  }, [counts]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-slate-600 font-semibold text-center">Sign in to open your seller dashboard.</p>
        <Link to="/signin" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Sign in</Link>
      </div>
    );
  }

  if (user.role !== 'seller' || !dash) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-slate-600 font-semibold">{user.role !== 'seller' ? 'This page is for seller accounts.' : 'Could not load your dashboard.'}</p>
        <Link to="/enter" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Go to the mall</Link>
      </div>
    );
  }

  const { products, whatsapp_number: number, billing } = dash;
  const live = billing.paid || !billing.required;

  const saveNumber = async () => {
    const normalized = normalizeNigerianNumber(numberInput);
    if (!normalized) {
      setNumberError('Enter a valid Nigerian mobile number, e.g. 0801 234 5678.');
      return;
    }
    try {
      await api('/seller/whatsapp', { method: 'PUT', body: { number: normalized } });
      setEditingNumber(false);
      setNumberError(null);
      await load();
    } catch (err) {
      setNumberError(err instanceof Error ? err.message : 'Could not save the number.');
    }
  };

  const goToBilling = async (path: '/billing/checkout' | '/billing/portal') => {
    setBillingBusy(true);
    setBillingNote(null);
    try {
      const r = await api<{ url: string }>(path, { method: 'POST' });
      window.location.href = r.url;
    } catch (err) {
      setBillingNote(err instanceof Error ? err.message : 'Something went wrong.');
      setBillingBusy(false);
    }
  };

  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(f);
    setPhotoPreview(URL.createObjectURL(f));
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY_FORM);
    setPhoto(null);
    setPhotoPreview(null);
    setFormError(null);
  };

  const submitProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const price = parseInt(form.price, 10);
    const original = parseInt(form.original_price, 10);
    if (!form.title.trim() || isNaN(price) || isNaN(original) || price <= 0 || original < price) {
      setFormError('Check the title and prices. The "usual" price must be at least the sale price.');
      return;
    }
    if (!photo) {
      setFormError('Add a real photo of the item.');
      return;
    }
    setSaving(true);
    try {
      const blob = await resizeImage(photo);
      const up = await api<{ url: string }>('/seller/images', { raw: blob });
      await api('/seller/products', {
        body: {
          title: form.title.trim(),
          description: form.description.trim(),
          price,
          original_price: original,
          stock: parseInt(form.stock, 10) || 0,
          image_url: up.url,
        },
      });
      closeForm();
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the listing.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: Product) => {
    await api(`/seller/products/${p.id}`, { method: 'PATCH', body: { is_active: !p.is_active } }).catch(() => undefined);
    await load();
  };

  const removeProduct = async (id: string) => {
    await api(`/seller/products/${id}`, { method: 'DELETE' }).catch(() => undefined);
    setConfirmId(null);
    await load();
  };

  const doSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const inputCls = 'w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-300 outline-none';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Link to="/world/grocery" className="text-sm font-semibold text-slate-600 hover:text-slate-900">View the mall</Link>
            <button onClick={doSignOut} className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-red-600 transition-colors">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Seller Dashboard</h1>
            <p className="text-slate-500 flex flex-wrap items-center gap-x-3">
              <span>Welcome back, {profile?.display_name ?? 'seller'}</span>
              {dash.seller_verified ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-sm"><BadgeCheck className="w-4 h-4" /> Verified seller</span>
              ) : (
                <span className="text-sm text-slate-400">Not yet verified. The SpeedMall team verifies sellers.</span>
              )}
            </p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            disabled={!number}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold shadow-lg shadow-orange-200 hover:shadow-xl transition-shadow disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" /> List a product
          </button>
        </div>

        <BillingCard billing={billing} onSubscribe={() => goToBilling('/billing/checkout')} onManage={() => goToBilling('/billing/portal')} busy={billingBusy} note={billingNote} />

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-8">
          <p className="font-bold text-slate-900 flex items-center gap-2"><MessageCircle className="w-5 h-5 text-[#25D366]" /> Your WhatsApp number</p>
          <p className="text-sm text-slate-500 mb-3">Interested buyers are sent to this number after they see the Shield Pay reminder. Only signed-in buyers who tap a listing can reach it.</p>
          {editingNumber || !number ? (
            <div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={numberInput}
                  onChange={(e) => { setNumberInput(e.target.value); setNumberError(null); }}
                  placeholder="0801 234 5678"
                  inputMode="tel"
                  className={`${inputCls} max-w-xs`}
                />
                <button onClick={saveNumber} className="px-5 py-3 rounded-xl bg-slate-900 text-white font-bold">Save number</button>
                {number && <button onClick={() => { setEditingNumber(false); setNumberError(null); }} className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold">Cancel</button>}
              </div>
              {numberError && <p className="text-sm text-red-600 mt-2">{numberError}</p>}
              {!number && <p className="text-sm text-amber-700 mt-2">Add your WhatsApp number to start listing products.</p>}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="font-extrabold text-slate-900 text-lg">{formatLocalNumber(number)}</span>
              <button onClick={() => { setNumberInput(formatLocalNumber(number)); setEditingNumber(true); }} className="text-sm font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
                <Pencil className="w-3.5 h-3.5" /> Change
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { icon: Eye, label: 'Shelf views', value: totals.view, color: 'bg-blue-50 text-blue-600' },
            { icon: MousePointerClick, label: 'Clicks', value: totals.click, color: 'bg-purple-50 text-purple-600' },
            { icon: MessageCircle, label: 'WhatsApp chats started', value: totals.whatsapp, color: 'bg-emerald-50 text-emerald-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                <s.icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
              <p className="text-sm text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>

        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-slate-400" /> Your listings
        </h2>
        {products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <p className="font-semibold text-slate-600">No products yet.</p>
            <p className="text-sm text-slate-400 mt-1">{number ? 'List your first deal and it appears on the mall shelves.' : 'Add your WhatsApp number above, then list your first deal.'}</p>
          </div>
        ) : (
          <div className="space-y-3 mb-10">
            {products.map((p) => {
              const c = counts[p.id] ?? { view: 0, click: 0, whatsapp: 0 };
              const pct = percentOff(p.price, p.original_price);
              return (
                <div key={p.id} className={`bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-4 ${p.is_active ? '' : 'opacity-60'}`}>
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {p.title} {pct > 0 && <span className="ml-1 text-xs font-extrabold text-red-500">-{pct}%</span>}
                      {!p.is_active && <span className="ml-2 text-xs font-bold text-slate-500">Sold out / paused</span>}
                      {p.is_active && !live && <span className="ml-2 text-xs font-bold text-amber-600">Hidden until fee is paid</span>}
                    </p>
                    <p className="text-sm text-slate-500">{money(p.price)} · {p.stock} available</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 text-center">
                    <div><p className="font-extrabold text-slate-900">{c.view}</p><p className="text-xs text-slate-400">views</p></div>
                    <div><p className="font-extrabold text-slate-900">{c.click}</p><p className="text-xs text-slate-400">clicks</p></div>
                    <div><p className="font-extrabold text-emerald-600">{c.whatsapp}</p><p className="text-xs text-slate-400">chats</p></div>
                  </div>
                  <button onClick={() => toggleActive(p)} className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500" title={p.is_active ? 'Mark sold out' : 'Put back on the shelf'}>
                    {p.is_active ? <PauseCircle className="w-5 h-5" /> : <PlayCircle className="w-5 h-5" />}
                  </button>
                  {confirmId === p.id ? (
                    <button onClick={() => removeProduct(p.id)} className="px-3 py-2 rounded-full bg-red-500 text-white text-xs font-bold">Confirm remove</button>
                  ) : (
                    <button onClick={() => setConfirmId(p.id)} className="w-9 h-9 rounded-full hover:bg-red-50 flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors" title="Remove listing">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center px-6" onClick={closeForm}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submitProduct} className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-extrabold text-slate-900">List a discounted product</h3>
              <button type="button" onClick={closeForm} aria-label="Close" className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-4">
              <input required maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Product title" className={inputCls} />
              <textarea maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description (size, brand, condition)" rows={2} className={inputCls} />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Sale price (₦)</label>
                  <input required type="number" min="1" step="1" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Usual price (₦)</label>
                  <input required type="number" min="1" step="1" inputMode="numeric" value={form.original_price} onChange={(e) => setForm({ ...form, original_price: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Available</label>
                  <input required type="number" min="0" inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Photo of the actual item</label>
                <label className="flex items-center justify-center gap-2 h-36 rounded-2xl border-2 border-dashed border-slate-300 hover:border-orange-400 cursor-pointer overflow-hidden bg-slate-50">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="flex items-center gap-2 text-slate-500 font-semibold"><ImagePlus className="w-5 h-5" /> Tap to add a photo</span>
                  )}
                  <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
                </label>
              </div>
              {formError && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{formError}</p>}
              <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 disabled:opacity-60 flex items-center justify-center gap-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Put it on the shelf
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
