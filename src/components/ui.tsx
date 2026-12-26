import { Link } from 'react-router-dom';
import { BadgeCheck, ShoppingBasket } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const avatarEmojis: Record<string, string> = {
  sparkle: '😄', cool: '😎', adventure: '🤠', genius: '🤓',
  star: '🤩', chill: '😌', hustler: '😤', unicorn: '🦄', store: '🏪',
};

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 group">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:scale-105 transition-transform">
        <ShoppingBasket className="w-5 h-5 text-white" strokeWidth={2.5} />
      </div>
      <span className="text-xl font-extrabold tracking-tight text-slate-900">
        Speed<span className="text-orange-500">Mall</span>
      </span>
    </Link>
  );
}

export function AvatarChip() {
  const { profile } = useAuth();
  const emoji = profile ? avatarEmojis[profile.avatar] ?? '🙂' : '🙂';
  return (
    <Link
      to={profile ? '/account' : '/signin'}
      className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors"
    >
      <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-lg shadow-sm">
        {emoji}
      </span>
      <span className="text-sm font-semibold text-slate-700 hidden sm:block max-w-[120px] truncate">
        {profile?.display_name || 'Account'}
      </span>
    </Link>
  );
}

export function DiscountBadge({ percent }: { percent: number }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold shadow">
      -{percent}%
    </span>
  );
}

export function SellerBadge({ verified }: { verified?: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
      <BadgeCheck className="w-3.5 h-3.5" /> Verified seller
    </span>
  ) : (
    <span className="text-slate-400">Not yet verified</span>
  );
}

export function percentOff(price: number, original: number): number {
  if (!original || original <= price) return 0;
  return Math.round(((original - price) / original) * 100);
}

export function money(n: number): string {
  return `₦${Math.round(n).toLocaleString('en-NG')}`;
}

