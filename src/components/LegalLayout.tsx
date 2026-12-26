import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui';
import { SITE } from '@/lib/site';

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
        <Logo />
        <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Home</Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 pb-20">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-2">{title}</h1>
        <p className="text-sm text-slate-500 mb-10">Last updated {SITE.policyDate}</p>
        <div className="space-y-8 text-slate-700 leading-relaxed [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-slate-900 [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_a]:underline [&_a]:font-semibold [&_table]:w-full [&_table]:text-sm [&_th]:text-left [&_th]:py-2 [&_th]:pr-4 [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top [&_tr]:border-b [&_tr]:border-slate-200">
          {children}
        </div>
        <p className="mt-12 text-sm text-slate-500">
          <Link to="/privacy">Privacy Policy</Link> · <Link to="/terms">Terms of Service</Link> · <Link to="/safety">Safety</Link>
        </p>
      </main>
    </div>
  );
}

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2>{title}</h2>
    <div className="space-y-3">{children}</div>
  </section>
);
