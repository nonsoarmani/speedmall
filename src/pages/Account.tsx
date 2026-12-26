import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Loader2, LogOut, Pencil, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/ui';

export default function Account() {
  const { user, loading, signOut, setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-slate-600 font-semibold">Sign in to see your account.</p>
        <Link to="/signin" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Sign in</Link>
      </div>
    );
  }

  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/me', { method: 'DELETE', body: { password } });
      setUser(null);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the account.');
      setBusy(false);
    }
  };

  const card = 'bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-5';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
        <Logo />
        <Link to={user.role === 'seller' ? '/seller' : `/world/${user.assigned_world ?? 'grocery'}`} className="text-sm font-semibold text-slate-600 hover:text-slate-900">
          {user.role === 'seller' ? 'Seller dashboard' : 'Back to the mall'}
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 pb-20">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-6">Your account</h1>

        <section className={card}>
          <p className="text-sm text-slate-500">Signed in as</p>
          <p className="font-bold text-slate-900">{user.display_name || 'No name yet'}</p>
          <p className="text-slate-600 text-sm">{user.email}</p>
          <p className="text-slate-500 text-sm mt-1">
            {user.role === 'seller' ? 'Seller' : 'Shopper'}{user.city ? ` · ${user.city}` : ''}
          </p>
          <div className="flex flex-wrap gap-3 mt-4">
            <Link to="/onboarding" className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-300 text-sm font-bold text-slate-700 hover:border-slate-400">
              <Pencil className="w-4 h-4" /> Edit profile
            </Link>
            <button
              onClick={async () => { await signOut(); navigate('/'); }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-300 text-sm font-bold text-slate-700 hover:border-slate-400"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-bold text-slate-900 mb-1">Your data</h2>
          <p className="text-sm text-slate-600 mb-4">Download a copy of what SpeedMall holds about you. See our <Link to="/privacy" className="underline font-semibold">Privacy Policy</Link>.</p>
          <a href="/api/me/export" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-sm font-bold">
            <Download className="w-4 h-4" /> Download my data
          </a>
        </section>

        <section className="bg-red-50 border border-red-200 rounded-2xl p-6">
          <h2 className="font-bold text-red-800 mb-1">Delete my account</h2>
          <p className="text-sm text-red-900/80 mb-4">
            This permanently removes your account{user.role === 'seller' ? ', listings, photos and WhatsApp number, and cancels your listing-fee subscription' : ''}. It cannot be undone.
          </p>
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-red-300 text-red-700 text-sm font-bold">
              <Trash2 className="w-4 h-4" /> Delete my account
            </button>
          ) : (
            <form onSubmit={deleteAccount} className="space-y-3 max-w-sm">
              <label htmlFor="pw" className="block text-sm font-semibold text-red-900">Enter your password to confirm</label>
              <input
                id="pw"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-red-300 outline-none focus:ring-2 focus:ring-red-300 bg-white"
              />
              {error && <p className="text-sm text-red-700">{error}</p>}
              <div className="flex gap-3">
                <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-full bg-red-600 text-white font-bold text-sm disabled:opacity-60 inline-flex items-center gap-2">
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />} Permanently delete
                </button>
                <button type="button" onClick={() => { setConfirmDelete(false); setPassword(''); setError(null); }} className="px-5 py-2.5 rounded-full bg-white border border-slate-300 text-slate-700 font-bold text-sm">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
