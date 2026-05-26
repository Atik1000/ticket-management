import Link from 'next/link';
import {
  LayoutGrid,
  GanttChart,
  Sparkles,
  Users,
  Bell,
  Calendar,
  Shield,
  Zap,
  Check,
} from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
      <nav className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/70 backdrop-blur dark:border-slate-800/60 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
              <LayoutGrid className="h-4 w-4" />
            </span>
            Ticket Board
          </Link>
          <div className="hidden items-center gap-6 text-sm text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">Features</a>
            <a href="#preview" className="hover:text-slate-900 dark:hover:text-white">Preview</a>
            <a href="#testimonials" className="hover:text-slate-900 dark:hover:text-white">Testimonials</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white">Pricing</a>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-6 pb-20 pt-20 text-center">
        <div className="pointer-events-none absolute inset-x-0 -top-10 -z-10 mx-auto h-72 max-w-3xl bg-gradient-to-r from-brand/20 via-fuchsia-400/10 to-cyan-400/20 blur-3xl" />
        <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
          <Sparkles className="h-3 w-3" /> All-in-one task management
        </span>
        <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-6xl">
          Plan, track, and ship — <span className="bg-gradient-to-r from-brand to-fuchsia-500 bg-clip-text text-transparent">together.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
          A modern Kanban board with drag-and-drop, real-time collaboration, comments, file
          attachments, and analytics. Built for small teams who want something simple that just works.
        </p>
        <div className="mt-10 flex justify-center gap-3">
          <Link
            href="/register"
            className="rounded-lg bg-brand px-6 py-3 font-semibold text-white shadow hover:bg-brand-dark"
          >
            Start free
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            Sign in
          </Link>
        </div>
      </section>

      {/* Kanban preview */}
      <section id="preview" className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900 md:p-6">
          <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-4">
            {[
              { name: 'Pending', count: 4, accent: 'bg-slate-400', bg: 'bg-slate-100 dark:bg-slate-800/60' },
              { name: 'Ongoing', count: 3, accent: 'bg-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/40' },
              { name: 'Submitted', count: 2, accent: 'bg-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/40' },
              { name: 'Complete', count: 5, accent: 'bg-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
            ].map((c) => (
              <div key={c.name} className={`${c.bg} rounded-2xl p-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${c.accent}`} />
                    <span className="text-sm font-semibold">{c.name}</span>
                  </div>
                  <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                    {c.count}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="h-16 rounded-xl bg-white/80 dark:bg-slate-900/60" />
                  <div className="h-16 rounded-xl bg-white/80 dark:bg-slate-900/60" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section id="features" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Everything you need to ship work</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-400">
            From quick capture to weekly review — Ticket Board has the essentials, none of the bloat.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <Feature
            icon={<GanttChart className="h-5 w-5" />}
            title="Drag-and-drop Kanban"
            body="Move tasks across Pending / Ongoing / Submitted / Complete with smooth optimistic updates."
          />
          <Feature
            icon={<Users className="h-5 w-5" />}
            title="Team collaboration"
            body="Invite teammates by username or email, assign tasks, and discuss in threaded comments."
          />
          <Feature
            icon={<Zap className="h-5 w-5" />}
            title="Realtime sync"
            body="Socket.IO keeps every browser in sync — moves, comments, and assignments stream live."
          />
          <Feature
            icon={<Bell className="h-5 w-5" />}
            title="Notifications"
            body="Get pinged when you're assigned, mentioned, or when a task you reported is completed."
          />
          <Feature
            icon={<Calendar className="h-5 w-5" />}
            title="Calendar view"
            body="See deadlines on a monthly grid and click-to-create tasks on any date."
          />
          <Feature
            icon={<Shield className="h-5 w-5" />}
            title="Secure by default"
            body="JWT auth with refresh rotation, helmet, rate limiting, and password reset out of the box."
          />
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Loved by lean teams</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-400">
            Used by indie founders, small product teams, and developer collectives.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <Testimonial
            quote="We moved off Trello in a weekend. The dashboard, comments, and drag-and-drop just work — and we self-host on the free tier."
            name="Priya M."
            role="CTO, FuzzPanda"
          />
          <Testimonial
            quote="Realtime updates without paying $10/user — finally. My designers and engineers actually agree on a tool now."
            name="Daniel O."
            role="Product Lead, Northbound"
          />
          <Testimonial
            quote="The AI board summary at the end of the week is genuinely useful. Saves me from writing the same status update three times."
            name="Lina W."
            role="Founder, Caretrace"
          />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Simple, honest pricing</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-400">
            Open source and self-hostable. Hosted plans cover servers and AI usage.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <PriceCard
            name="Self-hosted"
            price="Free"
            blurb="Run anywhere. MIT license."
            features={['Unlimited boards', 'Unlimited members', 'All core features', 'Bring your own DB']}
            cta="Read the docs"
            href="https://github.com/"
            highlight={false}
          />
          <PriceCard
            name="Team"
            price="$0"
            unit="forever on free tier"
            blurb="Hosted on Vercel + Render + Neon."
            features={['Up to 10 members', 'Realtime collaboration', 'Email notifications', 'Activity history']}
            cta="Start free"
            href="/register"
            highlight={true}
          />
          <PriceCard
            name="Pro"
            price="$8"
            unit="per user / month"
            blurb="For growing teams that need more."
            features={['Unlimited members', 'AI board summaries', 'Daily backups', 'Priority support']}
            cta="Talk to us"
            href="/register"
            highlight={false}
          />
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-fuchsia-600 px-8 py-16 text-center text-white shadow-xl">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.25),transparent_60%)]" />
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Ready to ship work together?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-white/85">
            Spin up a board in 30 seconds. No credit card. Free forever for small teams.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/register"
              className="rounded-lg bg-white px-6 py-3 font-semibold text-brand shadow hover:bg-slate-50"
            >
              Create your board
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-white/40 bg-white/10 px-6 py-3 font-semibold text-white hover:bg-white/20"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500 md:flex-row">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-brand text-white">
              <LayoutGrid className="h-3 w-3" />
            </span>
            Ticket Board
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">Features</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white">Pricing</a>
            <Link href="/login" className="hover:text-slate-900 dark:hover:text-white">Sign in</Link>
          </div>
          <div className="text-xs">© {new Date().getFullYear()} Ticket Board · MIT</div>
        </div>
      </footer>
    </main>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/10 text-brand">{icon}</span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{body}</p>
    </div>
  );
}

function Testimonial({ quote, name, role }: { quote: string; name: string; role: string }) {
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <blockquote className="text-sm leading-6 text-slate-700 dark:text-slate-300">
        “{quote}”
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 text-sm font-semibold text-white">
          {name[0]}
        </span>
        <div>
          <div className="text-sm font-semibold">{name}</div>
          <div className="text-xs text-slate-500">{role}</div>
        </div>
      </figcaption>
    </figure>
  );
}

function PriceCard({
  name,
  price,
  unit,
  blurb,
  features,
  cta,
  href,
  highlight,
}: {
  name: string;
  price: string;
  unit?: string;
  blurb: string;
  features: string[];
  cta: string;
  href: string;
  highlight: boolean;
}) {
  return (
    <div
      className={
        'flex flex-col rounded-2xl border p-6 shadow-sm ' +
        (highlight
          ? 'border-brand bg-brand/5 ring-1 ring-brand dark:bg-brand/10'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')
      }
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{name}</h3>
        {highlight && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Popular
          </span>
        )}
      </div>
      <div className="mt-4 flex items-end gap-1">
        <span className="text-4xl font-bold">{price}</span>
        {unit && <span className="text-xs text-slate-500">{unit}</span>}
      </div>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{blurb}</p>
      <ul className="mt-5 space-y-2 text-sm">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-500" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className={
          'mt-6 inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition ' +
          (highlight
            ? 'bg-brand text-white hover:bg-brand-dark'
            : 'border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800')
        }
      >
        {cta}
      </Link>
    </div>
  );
}
