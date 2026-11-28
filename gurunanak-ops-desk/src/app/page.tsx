import Link from "next/link";

const problems = [
  {
    emoji: "📞",
    title: "Booking requests slip away",
    body: "A patient calls, sends a WhatsApp or books online — then nobody calls back. The request lives on a sticky note or in one person's phone.",
  },
  {
    emoji: "🏕️",
    title: "Camp patients get lost",
    body: "Our diabetes and blood pressure camps find people who need care. But after the camp, many never make it to the clinic.",
  },
  {
    emoji: "🧪",
    title: "“Where is my result?”",
    body: "Reception can't easily see if a test is still in the lab, ready, or stuck — so patients wait, call again, or give up.",
  },
];

const features = [
  {
    href: "/bookings",
    tag: "Bookings",
    title: "One inbox for every booking",
    body: "Phone, online and WhatsApp requests land in one list. Staff see the free slots, confirm in one click, and the patient gets an SMS in English or Kiswahili.",
    points: ["See free doctor slots", "Confirm, propose a time, or call back", "Ready-to-send SMS message"],
  },
  {
    href: "/camps",
    tag: "Camp follow-up",
    title: "From camp to clinic",
    body: "Every camp referral is tracked step by step — referred, contacted, booked, attended. The most urgent patients always show at the top.",
    points: ["Critical cases first", "Spot who missed their visit", "Rebook with one tap"],
  },
  {
    href: "/results",
    tag: "Results",
    title: "Find any result in seconds",
    body: "Search by name, phone number or receipt. See exactly where the test is, and get a warning if it is taking too long or has gone missing.",
    points: ["Simple step-by-step timeline", "Delayed & missing flags", "Clear answer for the patient"],
  },
];

const steps = [
  { n: "1", title: "A request comes in", body: "By phone, online, WhatsApp, or from a health camp." },
  { n: "2", title: "It goes on the board", body: "Everyone at the desk sees the same up-to-date list." },
  { n: "3", title: "Someone owns it", body: "Staff confirm, follow up, or flag it — nothing is forgotten." },
  { n: "4", title: "The patient is told", body: "A clear message in English or Kiswahili closes the loop." },
];

const audiences = [
  { title: "Reception", body: "Answer “where is my result?” in seconds, not minutes." },
  { title: "Outreach team", body: "Know exactly who to call after every camp." },
  { title: "Managers", body: "See open bookings, waiting referrals and stuck results at a glance." },
  { title: "Patients", body: "Get a reply, a booking and a result — without chasing." },
];

export default function LandingPage() {
  return (
    <div className="overflow-hidden">
      {/* Top bar */}
      <header className="landing-wrap flex items-center justify-between py-5">
        <Link href="/" className="brand-font text-2xl text-[var(--teal-deep)]">
          Guru Nanak <span className="text-[var(--muted)]">Ops Desk</span>
        </Link>
        <nav className="flex items-center gap-2">
          <a href="#how" className="btn btn-ghost hidden sm:inline-flex">
            How it works
          </a>
          <Link href="/dashboard" className="btn btn-primary">
            Open the desk →
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="landing-wrap grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div className="animate-rise">
          <span className="pill bg-[var(--mint)] text-[var(--teal-deep)]">
            For the front desk & outreach team at Guru Nanak Hospital
          </span>
          <h1 className="mt-5 text-4xl leading-[1.08] tracking-tight text-[var(--ink)] sm:text-5xl lg:text-6xl">
            Every patient request,{" "}
            <span className="hero-underline text-[var(--teal)]">looked after</span>{" "}
            until it&apos;s done.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-[var(--muted)]">
            Ops Desk is one simple board where staff see every booking request, every
            health-camp referral and every lab result — and what needs to happen next.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn btn-primary btn-lg">
              Try the live demo
            </Link>
            <a href="#how" className="btn btn-ghost btn-lg">
              See how it works
            </a>
          </div>
          <p className="mt-5 text-sm text-[var(--muted)]">
            🇰🇪 Works in English and Kiswahili · No training manual needed
          </p>
        </div>

        <HeroMockup />
      </section>

      {/* Problem */}
      <section className="bg-white/60 py-20">
        <div className="landing-wrap">
          <SectionHead
            eyebrow="The problem"
            title="Three places patients slip through the cracks"
            sub="Not because staff don't care — because the information is scattered across phones, notebooks and different desks."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {problems.map((p) => (
              <div key={p.title} className="panel p-6">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--paper-2)] text-2xl">
                  {p.emoji}
                </div>
                <h3 className="mt-4 text-xl">{p.title}</h3>
                <p className="mt-2 text-[var(--muted)]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution */}
      <section className="py-20">
        <div className="landing-wrap">
          <SectionHead
            eyebrow="The solution"
            title="One shared board. Three simple tools."
            sub="Each tool answers one question staff hear every day."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {features.map((f, i) => (
              <Link
                key={f.href}
                href={f.href}
                className="panel group flex flex-col p-7 transition hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="pill bg-[var(--mint)] text-[var(--teal-deep)]">{f.tag}</span>
                  <span className="brand-font text-4xl text-[var(--line)]">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-2xl">{f.title}</h3>
                <p className="mt-3 text-[var(--muted)]">{f.body}</p>
                <ul className="mt-5 space-y-2">
                  {f.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm font-medium">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--teal)] text-[10px] text-white">
                        ✓
                      </span>
                      {pt}
                    </li>
                  ))}
                </ul>
                <span className="mt-auto pt-6 text-sm font-semibold text-[var(--teal)] group-hover:underline">
                  Open {f.tag.toLowerCase()} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-6 bg-[var(--teal-deep)] py-20 text-white">
        <div className="landing-wrap">
          <SectionHead
            dark
            eyebrow="How it works"
            title="From “hello” to “all done” in four steps"
          />
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n} className="rounded-2xl border border-white/15 bg-white/5 p-6">
                <span className="brand-font grid h-11 w-11 place-items-center rounded-full bg-[var(--mint)] text-xl text-[var(--teal-deep)]">
                  {s.n}
                </span>
                <h3 className="mt-4 text-xl">{s.title}</h3>
                <p className="mt-2 text-white/75">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Language */}
      <section className="py-20">
        <div className="landing-wrap grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHead
              left
              eyebrow="Speaks your patients' language"
              title="English or Kiswahili — with one tap"
              sub="Staff can switch the whole desk between English and Kiswahili, and every patient message is ready in the language the patient prefers."
            />
          </div>
          <div className="space-y-4">
            <SmsBubble
              lang="English"
              text="Hi Wanjiru, your Diabetes Clinic visit is confirmed for Tue 9:00 AM. Reply 1 to confirm, 2 to reschedule. — Guru Nanak"
            />
            <SmsBubble
              lang="Kiswahili"
              text="Habari Wanjiru, miadi yako katika Diabetes Clinic imethibitishwa: Jumanne saa 3:00 asubuhi. Jibu 1 kuthibitisha, 2 kubadilisha. — Guru Nanak"
              offset
            />
          </div>
        </div>
      </section>

      {/* Who it helps */}
      <section className="bg-white/60 py-20">
        <div className="landing-wrap">
          <SectionHead eyebrow="Who it helps" title="Easier days for everyone" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((a) => (
              <div key={a.title} className="panel p-6">
                <h3 className="text-xl text-[var(--teal-deep)]">{a.title}</h3>
                <p className="mt-2 text-[var(--muted)]">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="landing-wrap">
          <div className="cta-band rounded-[28px] px-8 py-14 text-center text-white sm:px-14">
            <h2 className="text-3xl sm:text-4xl">See it for yourself</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/80">
              The demo is loaded with sample patients. Click around, confirm a booking,
              follow up a camp referral — nothing you do affects real data.
            </p>
            <Link
              href="/dashboard"
              className="btn btn-lg mt-8 bg-white text-[var(--teal-deep)] hover:bg-[var(--mint)]"
            >
              Open the Ops Desk →
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing-wrap flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] py-8 text-sm text-[var(--muted)]">
        <p>
          <span className="brand-font text-[var(--teal-deep)]">Guru Nanak Ops Desk</span> · Front
          desk & outreach for Guru Nanak Hospital
        </p>
        <nav className="flex gap-4">
          <Link href="/bookings" className="hover:text-[var(--teal)]">Bookings</Link>
          <Link href="/camps" className="hover:text-[var(--teal)]">Camp follow-up</Link>
          <Link href="/results" className="hover:text-[var(--teal)]">Results</Link>
        </nav>
      </footer>
    </div>
  );
}

function SectionHead({
  eyebrow,
  title,
  sub,
  dark,
  left,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  dark?: boolean;
  left?: boolean;
}) {
  return (
    <div className={left ? "" : "mx-auto max-w-2xl text-center"}>
      <p
        className={`text-sm font-bold uppercase tracking-widest ${
          dark ? "text-[var(--mint)]" : "text-[var(--teal)]"
        }`}
      >
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl leading-tight sm:text-4xl">{title}</h2>
      {sub && (
        <p className={`mt-4 text-lg ${dark ? "text-white/75" : "text-[var(--muted)]"}`}>{sub}</p>
      )}
    </div>
  );
}

function SmsBubble({ lang, text, offset }: { lang: string; text: string; offset?: boolean }) {
  return (
    <div className={`panel max-w-md p-5 ${offset ? "ml-auto" : ""}`}>
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        <span>SMS · {lang}</span>
        <span className="pill bg-[#e4f5eb] text-[var(--ok)]">Ready to send</span>
      </div>
      <p className="mt-3">{text}</p>
    </div>
  );
}

function HeroMockup() {
  const rows = [
    { name: "Wanjiru K.", meta: "Diabetes Clinic · SW · 12 min ago", label: "New", tone: "info" },
    { name: "Ochieng M.", meta: "BP camp referral · Critical", label: "Call today", tone: "danger" },
    { name: "Receipt R-2041", meta: "HbA1c · In lab 3 days", label: "Delayed", tone: "warn" },
  ] as const;
  const toneClass = {
    info: "bg-[var(--mint)] text-[var(--teal-deep)]",
    danger: "bg-[#fde8e5] text-[var(--coral)]",
    warn: "bg-[#fff1df] text-[#8a5200]",
  };

  return (
    <div className="relative animate-rise-delay">
      <div className="hero-glow" aria-hidden />
      <div className="panel relative p-5 sm:p-6" aria-label="Example of the Ops Desk board">
        <div className="flex items-center justify-between">
          <p className="brand-font text-lg text-[var(--teal-deep)]">Today at the desk</p>
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--line)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--line)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--line)]" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            ["5", "Open bookings"],
            ["4", "Waiting after camp"],
            ["2", "Stuck results"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-[var(--paper)] p-3">
              <p className="brand-font text-3xl text-[var(--teal-deep)]">{v}</p>
              <p className="mt-1 text-xs font-semibold text-[var(--muted)]">{l}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{r.name}</p>
                <p className="text-xs text-[var(--muted)]">{r.meta}</p>
              </div>
              <span className={`pill ${toneClass[r.tone]}`}>
                {r.tone !== "info" && <span className="flag-dot h-1.5 w-1.5 rounded-full bg-current" />}
                {r.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel float-card absolute -bottom-6 -left-4 hidden max-w-[240px] p-4 sm:block">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ok)]">✓ Booking confirmed</p>
        <p className="mt-1 text-sm">SMS sent to Wanjiru in Kiswahili</p>
      </div>
    </div>
  );
}
