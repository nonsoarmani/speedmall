import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, MessageCircle, Package, Wallet } from 'lucide-react';
import { Logo } from '@/components/ui';

export default function Sellers() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="max-w-5xl mx-auto px-6 py-5">
        <Logo />
      </header>
      <main className="max-w-3xl mx-auto px-6 py-10 text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-4">Sell on SpeedMall</h1>
        <p className="text-lg text-slate-600 mb-10">
          Put your discounted products on the mall shelf. Interested buyers land straight in your WhatsApp, and you close the sale the way you already do.
        </p>
        <div className="grid md:grid-cols-2 gap-5 mb-12 text-left">
          {[
            { icon: Package, title: 'List in minutes', body: 'Add a photo, your price and the usual price. Your listing goes on the shelf while your monthly listing fee is paid.' },
            { icon: MessageCircle, title: 'Buyers come to your WhatsApp', body: 'Each buyer arrives with a message about the exact item. No payment setup needed.' },
            { icon: BarChart3, title: 'See what is working', body: 'Track views, clicks and chats started for every listing.' },
            { icon: Wallet, title: '₦2,500 a month, nothing per sale', body: 'A flat monthly listing fee by card or direct debit through Paystack. We take no cut of your sales, and you can cancel anytime.' },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <f.icon className="w-6 h-6 text-orange-500 mb-3" />
              <h3 className="font-bold text-slate-900 mb-1">{f.title}</h3>
              <p className="text-sm text-slate-600">{f.body}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-500 mb-8 max-w-xl mx-auto">
          Selling to a buyer in another city? Suggest OPay Shield Pay. Buyers see a reminder to use it, and it protects you from "I never received it" claims too.
        </p>
        <Link
          to="/signup"
          className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-slate-900 text-white font-bold text-lg hover:gap-3 transition-all"
        >
          Start selling <ArrowRight className="w-5 h-5" />
        </Link>
      </main>
    </div>
  );
}
