import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Handshake, MessageCircle, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui';

export default function Safety() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="max-w-3xl mx-auto px-6 py-5">
        <Logo />
      </header>
      <main className="max-w-3xl mx-auto px-6 pb-20">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-3">Shop safe on SpeedMall</h1>
        <p className="text-lg text-slate-600 mb-10">
          SpeedMall connects you to sellers. You chat on WhatsApp and agree the details yourselves. We do not take or hold payments, so a few habits keep your money safe.
        </p>

        <section className="bg-emerald-50 border-2 border-emerald-200 rounded-3xl p-6 mb-8">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
            <h2 className="text-2xl font-extrabold text-slate-900">Use OPay Shield Pay for other cities</h2>
          </div>
          <p className="text-slate-700 mb-4">
            Shield Pay is an escrow feature in the OPay app. Instead of sending money straight to a seller, OPay holds your payment until you confirm you received your item. You and the seller both need OPay accounts.
          </p>
          <ol className="list-decimal pl-6 space-y-1.5 text-slate-700">
            <li>Agree the item, price and delivery with the seller on WhatsApp.</li>
            <li>Ask the seller to take payment with Shield Pay in the OPay app.</li>
            <li>OPay holds the money while the seller delivers.</li>
            <li>Check the item. When you are happy, confirm in the app and OPay releases the money.</li>
          </ol>
          <p className="text-sm text-slate-500 mt-4">
            Fees, time limits and dispute rules are set by OPay, so check the OPay app for the latest. SpeedMall is not affiliated with OPay.
          </p>
        </section>

        <div className="grid md:grid-cols-2 gap-5 mb-10">
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <Handshake className="w-6 h-6 text-orange-500 mb-3" />
            <h3 className="font-bold text-slate-900 mb-2">Same city?</h3>
            <p className="text-slate-600 text-sm leading-relaxed">Meet in a busy public place, check the item properly, and pay only when you are satisfied.</p>
          </div>
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <MessageCircle className="w-6 h-6 text-orange-500 mb-3" />
            <h3 className="font-bold text-slate-900 mb-2">Keep it in the chat</h3>
            <p className="text-slate-600 text-sm leading-relaxed">Agree everything in writing on WhatsApp. Screenshots help if there is ever a disagreement.</p>
          </div>
        </div>

        <section className="bg-amber-50 border border-amber-200 rounded-3xl p-6 mb-10">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
            <h2 className="text-xl font-extrabold text-slate-900">Walk away if a seller</h2>
          </div>
          <ul className="list-disc pl-6 space-y-1.5 text-slate-700">
            <li>asks you to send money to a personal account first, to "reserve" the item</li>
            <li>refuses Shield Pay when you are in different cities</li>
            <li>rushes you ("only one left, pay now") or will not answer simple questions</li>
            <li>sends you to another app, website or link to pay</li>
          </ul>
        </section>

        <Link to="/" className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-slate-900 text-white font-bold hover:gap-3 transition-all">
          Back to the mall <ArrowRight className="w-5 h-5" />
        </Link>
      </main>
    </div>
  );
}
