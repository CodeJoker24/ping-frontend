import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';

export const fieldLabelClass =
  'block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2';

export const inputClass =
  'w-full rounded-xl border border-softslate bg-porcelain py-2.5 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-signal focus:ring-2 focus:ring-signal/20 focus:outline-none transition-colors dark:border-white/10 dark:bg-white/5 dark:text-[#F8F7F4] dark:placeholder:text-slate-500';

export const primaryButtonClass =
  'w-full py-3 rounded-xl bg-signal hover:bg-[#0047D6] text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2';

function Brand({ compact = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="Ping home">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-signal">
        <MessageSquare className="h-4 w-4 text-white" />
      </span>
      {!compact && <span className="text-lg font-semibold tracking-[-0.03em]">ping</span>}
    </Link>
  );
}

export default function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <div className="auth-page relative min-h-[100dvh] overflow-hidden bg-porcelain text-slate-900 selection:bg-signal selection:text-white dark:bg-[#060910] dark:text-[#F8F7F4]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,#E2E8F0_1px,transparent_1px),linear-gradient(to_bottom,#E2E8F0_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] dark:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 hidden h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-signal/10 blur-3xl dark:block"
      />

      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 px-5 py-8 sm:px-8 md:grid-cols-[1fr_420px] md:gap-16 md:py-12">
        <section className="hidden md:block">
          <Brand />
          <p className="mt-14 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">{eyebrow}</p>
          <h2 className="mt-5 text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[0.96] tracking-[-0.055em]">
            Less noise.
            <br />
            <span className="text-signal">More signal.</span>
          </h2>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-slate-600 dark:text-slate-400">
            One place for your channels, groups and direct messages. Built for the conversations that matter.
          </p>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-softslate pt-5 font-mono text-[10px] uppercase tracking-widest text-slate-500 dark:border-white/10">
            <span>Realtime</span>
            <span>Private by default</span>
            <span>Yours to keep</span>
          </div>
        </section>

        <section className="w-full">
          <div className="mb-8 flex items-center justify-between md:hidden">
            <Brand />
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">{eyebrow}</span>
          </div>

          <div className="rounded-2xl border border-softslate bg-white p-6 shadow-[0_20px_60px_-35px_rgba(0,87,255,0.35)] dark:border-white/10 dark:bg-[#0B1120] dark:shadow-none sm:p-8">
            <div className="mb-7">
              <h1 className="text-2xl font-semibold tracking-[-0.03em]">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
            </div>
            {children}
          </div>

          <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-widest text-slate-500">
            © {new Date().getFullYear()} Ping
          </p>
        </section>
      </div>
    </div>
  );
}
