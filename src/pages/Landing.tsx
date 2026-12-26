import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Tag, Store, MessageCircle, ShieldCheck, Handshake, PackageCheck, Wallet } from 'lucide-react';
import { Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export default function Landing() {
  const { session } = useAuth();

  const ctaHref = session ? '/enter' : '/signup';
  const ctaLabel = session ? 'Enter the Mall' : 'Join SpeedMall';

  return (
    <div className="min-h-screen bg-slate-50">
      <a href="#shield-pay" className="block bg-emerald-700 text-white text-center text-sm font-semibold px-4 py-2.5 hover:bg-emerald-800 transition-colors">
        <ShieldCheck className="inline w-4 h-4 mr-1.5 -mt-0.5" />
        Buying from another city? Pay with OPay Shield Pay. Your money is held until you confirm delivery.
      </a>

      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3">
          <Link to="/signin" className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
            Sign in
          </Link>
          <Link
            to="/sellers"
            className="text-sm font-semibold px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:border-slate-400 transition-colors"
          >
            For sellers
          </Link>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 text-sm font-semibold mb-6">
            <Zap className="w-4 h-4" />
            Real products. Real sellers. Absurd discounts.
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1] mb-6">
            The mall where the deals
            <span className="bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent"> chase you.</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
            Pick an avatar. Tell us what you love. We drop you into a living Nigerian marketplace
            full of real products at jaw-dropping discounts. Waka the aisle, tap wetin you like, and chat the seller on WhatsApp.
          </p>
          <Link
            to={ctaHref}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-slate-900 text-white font-bold text-lg hover:bg-slate-800 hover:gap-3 transition-all shadow-xl shadow-slate-900/20"
          >
            {ctaLabel}
            <ArrowRight className="w-5 h-5" />
          </Link>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-20 grid md:grid-cols-3 gap-6">
          {[
            { icon: Tag, title: 'Up to 70% off', body: 'Sellers list real products at deep discounts for a limited crowd.' },
            { icon: Store, title: 'Walk the aisles', body: 'A game-like mall you explore with your avatar, not a boring list.' },
            { icon: MessageCircle, title: 'Chat the seller on WhatsApp', body: 'Tap a deal and we open WhatsApp with a message already written. No app to learn, no card to enter.' },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-5">
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">{f.title}</h3>
              <p className="text-slate-600 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </section>

        <section id="shield-pay" className="scroll-mt-4 max-w-6xl mx-auto px-6 pb-20">
          <div className="rounded-[2rem] bg-gradient-to-br from-emerald-700 to-teal-800 text-white p-8 md:p-12">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className="w-10 h-10 text-emerald-200" />
              <p className="text-emerald-200 font-bold">Stay safe when you buy</p>
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight mb-4 max-w-3xl">
              Buying from a seller in another city? Use OPay Shield Pay.
            </h2>
            <p className="text-emerald-50 text-lg max-w-3xl mb-8 leading-relaxed">
              Never send money to someone you have not met. With Shield Pay, OPay holds your payment and only releases it to the seller after you confirm your item arrived. You and the seller both need OPay accounts.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { icon: MessageCircle, t: 'Agree on WhatsApp', b: 'Settle the item, price and delivery with the seller.' },
                { icon: Wallet, t: 'Pay with Shield Pay', b: 'Pay inside the OPay app instead of sending a direct transfer.' },
                { icon: Handshake, t: 'OPay holds the money', b: 'The seller delivers while your payment stays protected.' },
                { icon: PackageCheck, t: 'Confirm and release', b: 'Happy with the item? Confirm and OPay pays the seller.' },
              ].map((s) => (
                <div key={s.t} className="bg-white/10 rounded-2xl p-5 border border-white/15">
                  <s.icon className="w-6 h-6 text-emerald-200 mb-3" />
                  <p className="font-bold mb-1">{s.t}</p>
                  <p className="text-sm text-emerald-50/90 leading-relaxed">{s.b}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/safety" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-emerald-800 font-bold hover:gap-3 transition-all">
                Read the safety guide <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-xs text-emerald-100/80 max-w-md">
                SpeedMall does not handle payments and is not affiliated with OPay. Check the OPay app for current Shield Pay fees and rules.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        SpeedMall, a gamified marketplace. Deals are real. Fun is too.
        <span className="mx-2">·</span>
        <Link to="/safety" className="underline hover:text-slate-800">Safety</Link>
        <span className="mx-2">·</span>
        <Link to="/privacy" className="underline hover:text-slate-800">Privacy</Link>
        <span className="mx-2">·</span>
        <Link to="/terms" className="underline hover:text-slate-800">Terms</Link>
      </footer>
    </div>
  );
}
