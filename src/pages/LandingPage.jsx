import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const FEATURES = [
  ['01', 'Instant by default', 'Messages, typing and read receipts land as they happen.'],
  ['02', 'Rooms for everything', 'Create channels, spin up groups, keep direct messages private.'],
  ['03', 'Secure at the core', 'Verified sessions and server-side checks on every request.'],
];

function ChatMockup() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-4 rounded-[28px] bg-signal/5" />
      <div className="relative overflow-hidden rounded-2xl border border-softslate bg-white shadow-[0_30px_70px_-35px_rgba(0,87,255,0.45)]">
        <div className="flex items-center justify-between border-b border-softslate px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-signal" />
            <span className="font-mono text-xs text-slate-600"># general</span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400">12 online</span>
        </div>

        <div className="space-y-4 px-5 py-6">
          <div className="max-w-[80%]">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">Maya · 09:41</p>
            <div className="rounded-xl rounded-tl-sm border border-softslate bg-porcelain px-4 py-3 text-sm text-slate-700">
              Morning — is the deploy clear?
            </div>
          </div>
          <div className="ml-auto max-w-[80%]">
            <p className="mb-1.5 text-right font-mono text-[10px] uppercase tracking-wider text-slate-400">You · 09:42</p>
            <div className="rounded-xl rounded-tr-sm bg-signal px-4 py-3 text-sm text-white">
              Clear. Shipping now.
            </div>
          </div>
          <div className="max-w-[80%]">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">Maya · 09:42</p>
            <div className="rounded-xl rounded-tl-sm border border-softslate bg-porcelain px-4 py-3 text-sm text-slate-700">
              Nice. 🔥
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-softslate px-5 py-4">
          <div className="flex-1 rounded-lg border border-softslate bg-porcelain px-3 py-2.5 text-sm text-slate-400">
            Message #general
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-signal text-sm text-white">↑</div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-5 rounded-lg border border-softslate bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-slate-500 shadow-sm">
        read · just now
      </div>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen overflow-hidden bg-porcelain text-slate-900 selection:bg-signal selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,#E2E8F0_1px,transparent_1px),linear-gradient(to_bottom,#E2E8F0_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />

      <nav className="relative mx-auto flex h-20 w-full max-w-6xl items-center justify-between border-b border-softslate px-6 md:px-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-2.5" aria-label="Ping home">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-signal">
            <span className="h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="text-lg font-semibold tracking-[-0.03em]">ping</span>
        </button>
        <div className="flex items-center gap-5">
          <button
            onClick={() => navigate('/login')}
            className="text-sm font-medium text-slate-600 transition-colors hover:text-signal"
          >
            Log in
          </button>
          <button
            onClick={() => navigate('/register')}
            className="rounded-lg bg-signal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0047D6]"
          >
            Get started
          </button>
        </div>
      </nav>

      <main className="relative mx-auto w-full max-w-6xl px-6 md:px-8">
        <section className="grid items-center gap-14 py-16 md:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">Ping / Realtime chat</p>
            <h1 className="mt-6 text-[clamp(3rem,8vw,5.75rem)] font-semibold leading-[0.94] tracking-[-0.055em]">
              Less noise.
              <br />
              <span className="text-signal">More signal.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-slate-600 md:text-lg">
              Channels, groups and direct messages that stay in sync. Open it, find your people, and start talking.
            </p>

            <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <button
                onClick={() => navigate('/register')}
                className="group inline-flex items-center gap-2 rounded-lg bg-signal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0047D6]"
              >
                Create an account
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-2 py-3 text-sm font-medium text-slate-600 transition-colors hover:text-signal"
              >
                Log in instead
              </button>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-softslate pt-5 font-mono text-[11px] uppercase tracking-widest text-slate-500">
              <span>Channels</span>
              <span>·</span>
              <span>Direct messages</span>
              <span>·</span>
              <span>Groups</span>
              <span>·</span>
              <span>Reactions</span>
            </div>
          </div>

          <ChatMockup />
        </section>

        <section className="border-t border-softslate py-14">
          <div className="grid gap-10 md:grid-cols-3 md:gap-0">
            {FEATURES.map(([number, title, body], index) => (
              <div
                key={number}
                className={index === 0 ? '' : 'md:border-l md:border-softslate md:pl-8'}
              >
                <span className="font-mono text-xs text-signal">{number}</span>
                <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-8 border-t border-softslate py-16 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">Ready when you are</p>
            <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.04em] md:text-4xl">
              Your people are one click away.
            </h2>
          </div>
          <button
            onClick={() => navigate('/register')}
            className="group inline-flex items-center gap-2 rounded-lg bg-signal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0047D6]"
          >
            Create your account
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </section>
      </main>

      <footer className="relative flex flex-col justify-between gap-2 border-t border-softslate px-6 py-6 text-xs text-slate-500 md:flex-row md:px-8">
        <span>© {new Date().getFullYear()} Ping.</span>
        <span className="font-mono uppercase tracking-widest">Built for conversation</span>
      </footer>
    </div>
  );
}
