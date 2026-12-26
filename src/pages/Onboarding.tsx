import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { api, type User } from '@/lib/api';
import { NG_CITIES } from '@/lib/cities';
import { normalizeNigerianNumber } from '@/lib/whatsapp';
import { AVATARS, INTERESTS, worldForInterests } from '@/lib/worlds';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/ui';

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, profile, loading, setUser } = useAuth();

  const [step, setStep] = useState(1);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [avatar, setAvatar] = useState(profile?.avatar ?? 'sparkle');
  const [gender, setGender] = useState(profile?.gender ?? '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [city, setCity] = useState(profile?.city ?? '');
  const [whatsapp, setWhatsapp] = useState('');
  const [role, setRole] = useState<'shopper' | 'seller'>(profile?.role ?? 'shopper');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const whatsappNumber = normalizeNigerianNumber(whatsapp);
  const step1Ok = !!name.trim() && !!city && (role !== 'seller' || !!whatsappNumber || !!profile);
  const world = useMemo(() => worldForInterests(interests), [interests]);
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/enter' && profile?.assigned_world) {
      navigate(profile.role === 'seller' ? '/seller' : `/world/${profile.assigned_world}`, { replace: true });
    }
  }, [location.pathname, profile, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-slate-600 mb-4">Sign up first to build your avatar.</p>
          <button onClick={() => navigate('/signup')} className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">
            Go to sign up
          </button>
        </div>
      </div>
    );
  }

  const toggleInterest = (id: string) => {
    setInterests((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
  };

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      // The account type is chosen once and then locked by the server.
      const r = await api<{ user: User }>('/me/profile', {
        method: 'PUT',
        body: {
          display_name: name.trim(),
          avatar: role === 'seller' ? 'store' : avatar,
          gender: role === 'seller' ? null : gender || null,
          interests,
          city,
          role,
          whatsapp_number: role === 'seller' ? whatsapp : undefined,
        },
      });
      setUser(r.user);
      navigate(r.user.role === 'seller' ? '/seller' : `/world/${r.user.assigned_world ?? 'grocery'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-orange-50">
      <header className="max-w-4xl mx-auto px-6 py-5 flex items-center justify-between">
        <Logo />
        <span className="text-sm font-bold text-slate-400">Step {step} of 3</span>
      </header>

      <main className="max-w-2xl mx-auto px-6 pb-24">
        {step === 1 && (
          <section className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Wetin we go call you?</h1>
            <p className="text-slate-500 mb-8">This is the name other shoppers go see for the mall.</p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. DealHunterChidi"
              maxLength={30}
              className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 focus:border-orange-400 focus:ring-4 focus:ring-orange-100 outline-none text-lg font-semibold transition"
              autoFocus
            />
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <span className="text-sm font-semibold text-slate-600">I am joining as a:</span>
              {(['shopper', 'seller'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  disabled={!!profile}
                  className={`px-5 py-2.5 rounded-full font-bold capitalize transition-all ${
                    role === r ? 'bg-slate-900 text-white shadow-lg' : 'bg-white border border-slate-300 text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="mt-8">
              <label htmlFor="city" className="text-sm font-semibold text-slate-600 block mb-2">Which city are you in?</label>
              <select
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-white focus:border-orange-400 focus:ring-4 focus:ring-orange-100 outline-none font-semibold"
              >
                <option value="">Select your city</option>
                {NG_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <p className="text-xs text-slate-400 mt-1.5">We use this to remind you when a seller is outside your city.</p>
            </div>
            {role === 'seller' && (
              <div className="mt-6">
                <label htmlFor="wa" className="text-sm font-semibold text-slate-600 block mb-2">Your WhatsApp number</label>
                <input
                  id="wa"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="0801 234 5678"
                  inputMode="tel"
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-orange-400 focus:ring-4 focus:ring-orange-100 outline-none font-semibold"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  {whatsapp && !whatsappNumber ? 'Enter a valid Nigerian mobile number.' : 'Interested buyers will be sent here to chat with you.'}
                </p>
              </div>
            )}
            <button
              onClick={() => setStep(2)}
              disabled={!step1Ok}
              className="mt-10 inline-flex items-center gap-2 px-8 py-4 rounded-full bg-slate-900 text-white font-bold disabled:opacity-40 hover:gap-3 transition-all"
            >
              Next <ArrowRight className="w-5 h-5" />
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Pick your avatar</h1>
            <p className="text-slate-500 mb-8">This is how you go appear as you dey waka inside SpeedMall.</p>
            <div className="grid grid-cols-4 gap-4">
              {AVATARS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAvatar(a.id)}
                  className={`aspect-square rounded-3xl flex flex-col items-center justify-center gap-1 transition-all ${
                    avatar === a.id
                      ? 'bg-orange-100 border-2 border-orange-500 scale-105 shadow-lg shadow-orange-200'
                      : 'bg-white border-2 border-slate-100 hover:border-slate-300'
                  }`}
                >
                  <span className="text-4xl">{a.emoji}</span>
                  <span className="text-xs font-bold text-slate-500">{a.label}</span>
                </button>
              ))}
            </div>
            {role === 'shopper' && <div className="mt-8">
              <p className="text-sm font-semibold text-slate-600 mb-2">Gender (optional)</p>
              <div className="flex flex-wrap gap-3">
                {['female', 'male'].map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold capitalize transition-all ${
                      gender === g ? 'bg-orange-500 text-white' : 'bg-white border border-slate-300 text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>}
            <div className="mt-10 flex gap-3">
              <button onClick={() => setStep(1)} className="px-6 py-4 rounded-full bg-slate-200 text-slate-700 font-bold">Back</button>
              <button onClick={() => setStep(3)} className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-slate-900 text-white font-bold hover:gap-3 transition-all">
                Next <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="animate-fade-up">
            <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Wetin you love to buy?</h1>
            <p className="text-slate-500 mb-2">We go assign you to the world wey match am.</p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {INTERESTS.map((i) => (
                <button
                  key={i.id}
                  onClick={() => toggleInterest(i.id)}
                  className={`p-6 rounded-3xl text-left transition-all ${
                    interests.includes(i.id)
                      ? 'bg-gradient-to-br from-orange-100 to-amber-50 border-2 border-orange-500 shadow-lg shadow-orange-100'
                      : 'bg-white border-2 border-slate-100 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-3xl">
                      {i.id === 'groceries' ? '🛒' : i.id === 'food' ? '🍫' : i.id === 'cars' ? '🚗' : '👗'}
                    </span>
                    {interests.includes(i.id) && (
                      <span className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-slate-900">{i.label}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-slate-500 mb-6">
              {interests.length > 0 ? (
                <>You go enter <strong>{world.name}</strong> — {world.tagline}</>
              ) : (
                'Pick at least one to continue.'
              )}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="px-6 py-4 rounded-full bg-slate-200 text-slate-700 font-bold">Back</button>
              <button
                onClick={finish}
                disabled={interests.length === 0 || busy}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold disabled:opacity-40 hover:gap-3 transition-all shadow-lg shadow-orange-300"
              >
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Enter {world.name} <ArrowRight className="w-5 h-5" /></>}
              </button>
            </div>
            {error && <p className="mt-4 text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}
          </section>
        )}
      </main>
    </div>
  );
}
