import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBasket, Loader2 } from 'lucide-react';
import { api, type User } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function AuthForm({ mode }: { mode: 'signup' | 'signin' }) {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const r = await api<{ user: User }>('/auth/signup', { body: { email, password, accepted_terms: agreed } });
        setUser(r.user);
        navigate('/onboarding');
      } else {
        const r = await api<{ user: User }>('/auth/login', { body: { email, password } });
        setUser(r.user);
        navigate('/enter');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200 p-8 border border-slate-100">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-6">
          <ShoppingBasket className="w-7 h-7 text-white" strokeWidth={2.5} />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 text-center mb-1">
          {mode === 'signup' ? 'Join SpeedMall' : 'Welcome back'}
        </h1>
        <p className="text-slate-500 text-center text-sm mb-8">
          {mode === 'signup' ? 'The best deal market in Nigeria, all inside a mall.' : 'Sign in to keep shopping.'}
        </p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>
          )}
          {mode === 'signup' && (
            <label className="flex items-start gap-3 text-sm text-slate-600 leading-snug cursor-pointer">
              <input
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-5 h-5 rounded border-slate-300 accent-orange-500 shrink-0"
              />
              <span>
                I am 18 or older, and I agree to the{' '}
                <Link to="/terms" target="_blank" className="font-semibold text-orange-600 underline">Terms</Link> and have read the{' '}
                <Link to="/privacy" target="_blank" className="font-semibold text-orange-600 underline">Privacy Policy</Link>.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signup' ? 'Create my account' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          {mode === 'signup' ? (
            <>Already have an account? <Link to="/signin" className="font-semibold text-orange-600 hover:underline">Sign in</Link></>
          ) : (
            <>New to SpeedMall? <Link to="/signup" className="font-semibold text-orange-600 hover:underline">Create an account</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
