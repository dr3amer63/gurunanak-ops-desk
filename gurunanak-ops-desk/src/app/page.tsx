import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

const problems = [
  {
    title: "Booking requests slip away",
    body: "A patient calls, WhatsApps, or books online — then nobody calls back. The request lives on a sticky note or in one person's phone.",
  },
  {
    title: "Camp patients get lost",
    body: "Diabetes and blood pressure camps find people who need care. After the camp, many never make it to the clinic.",
  },
  {
    title: "“Where is my result?”",
    body: "Reception can't easily see if a test is still in the lab, ready, or stuck — so patients wait, call again, or give up.",
  },
];

const features = [
  {
    href: "/bookings",
    tag: "Bookings",
    title: "One inbox for every booking",
    body: "Phone, online and WhatsApp requests land in one list. Staff see free slots, confirm in one click, and the patient gets an SMS in English or Kiswahili.",
    points: ["See free doctor slots", "Confirm, propose a time, or call back", "Ready-to-send SMS"],
  },
  {
    href: "/camps",
    tag: "Camp follow-up",
    title: "From camp to clinic",
    body: "Every camp referral is tracked — referred, contacted, booked, attended. Urgent patients always show at the top.",
    points: ["Critical cases first", "Spot who missed their visit", "Rebook with one tap"],
  },
  {
    href: "/results",
    tag: "Results",
    title: "Find any result in seconds",
    body: "Search by name, phone or receipt. See exactly where the test is, and get a warning if it is delayed or missing.",
    points: ["Step-by-step timeline", "Delayed & missing flags", "Clear answer for the patient"],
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
    <div className="overflow-hidden bg-white">
      {/* Hospital header-top */}
      <div className="site-topbar">
        <div className="landing-wrap flex flex-wrap items-center justify-between gap-2 py-2.5">
          <a href="https://gurunanakhospital.co.ke/" target="_blank" rel="noreferrer">
            <span className="accent">●</span> Pangani, Muranga Road
          </a>
          <div className="flex flex-wrap items-center gap-4">
            <a href="https://gurunanakhospital.co.ke/" target="_blank" rel="noreferrer">
              Privacy Policy
            </a>
            <a href="tel:+254709157000">
              <span className="accent">●</span> 0709 157 000 / 0722 023 884
            </a>
          </div>
        </div>
      </div>

      {/* Hospital navbar */}
      <header className="site-navbar sticky top-0 z-40">
        <div className="landing-wrap flex items-center justify-between gap-4 py-3">
          <BrandMark href="/" />
          <nav className="flex items-center gap-2">
            <a href="#how" className="btn btn-ghost hidden sm:inline-flex">
              How it works
            </a>
            <a href="#about" className="btn btn-ghost hidden md:inline-flex">
              About Ops Desk
            </a>
            <Link href="/dashboard" className="btn btn-primary">
              Open desk
            </Link>
          </nav>
        </div>
      </header>

      {/* Full-bleed hero — same pattern as gurunanakhospital.co.ke */}
      <section className="hospital-hero">
        <div className="landing-wrap w-full py-20 sm:py-28">
          <div className="max-w-2xl animate-rise">
            <p className="hero-kicker">Ops Desk</p>
            <h1>
              Every patient request, <span>looked after</span>
            </h1>
            <p>
              Built for Guru Nanak Hospital&apos;s front desk and outreach team — one board for
              bookings, camp referrals and lab results, until each request is done.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/dashboard" className="btn btn-primary btn-lg">
                Try the live demo
              </Link>
              <a href="#how" className="btn btn-lg bg-white text-[var(--color-dark)] hover:bg-[var(--theme-color)] hover:text-white">
                How it works
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* About-style strip */}
      <section id="about" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="landing-wrap grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="section-kicker">About Ops Desk</p>
            <h2 className="mt-3 text-3xl text-[var(--color-dark)] sm:text-4xl">
              Compassionate care needs a calm desk
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-[var(--body-text-color)]">
              Guru Nanak Ramgarhia Sikh Hospital is a Level 4 hospital at Pangani. Ops Desk helps
              reception and outreach keep every booking, camp referral and result visible — the same
              spirit of excellence, trust and transparency patients already know from our hospital.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-12 w-12 place-items-center rounded-full bg-[var(--theme-color)] text-white shadow-[-5px_5px_0_rgba(6,33,180,0.12)]"
                  aria-hidden
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1L6.6 10.8z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium text-[var(--theme-color2)]">Call Now</p>
                  <a href="tel:+254709157000" className="text-lg font-bold text-[var(--theme-color)]">
                    +254 709 157 000
                  </a>
                </div>
              </div>
              <Link href="/dashboard" className="btn btn-primary">
                Open the desk
              </Link>
            </div>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* Problem */}
      <section className="bg-[var(--theme-bg-light)] py-16 sm:py-20">
        <div className="landing-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <p className="section-kicker">The challenge</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">Three places patients slip through</h2>
            <p className="mt-4 text-lg text-[var(--body-text-color)]">
              Not because staff don&apos;t care — because information is scattered across phones,
              notebooks and different desks.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {problems.map((p, i) => (
              <div key={p.title} className="panel p-6">
                <span className="brand-font grid h-11 w-11 place-items-center rounded-full bg-[var(--theme-color2)] text-lg font-bold text-[var(--theme-color)]">
                  0{i + 1}
                </span>
                <h3 className="mt-4 text-xl text-[var(--color-dark)]">{p.title}</h3>
                <p className="mt-2 text-[var(--body-text-color)]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution pillars */}
      <section className="bg-white py-16 sm:py-20">
        <div className="landing-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <p className="section-kicker">Our services for the desk</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">One shared board. Three tools.</h2>
            <p className="mt-4 text-lg text-[var(--body-text-color)]">
              Each tool answers one question staff hear every day.
            </p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {features.map((f, i) => (
              <Link
                key={f.href}
                href={f.href}
                className="panel group flex flex-col p-7 transition hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="pill bg-[var(--mint)] text-[var(--theme-color)]">{f.tag}</span>
                  <span className="brand-font text-4xl text-[var(--line)]">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-2xl text-[var(--color-dark)]">{f.title}</h3>
                <p className="mt-3 text-[var(--body-text-color)]">{f.body}</p>
                <ul className="mt-5 space-y-2">
                  {f.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm font-medium text-[var(--color-dark)]">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--theme-color)] text-[10px] text-white">
                        ✓
                      </span>
                      {pt}
                    </li>
                  ))}
                </ul>
                <span className="mt-auto pt-6 text-sm font-semibold uppercase tracking-wide text-[var(--theme-color)] group-hover:underline">
                  Open {f.tag.toLowerCase()} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 bg-[var(--theme-color)] py-16 text-white sm:py-20">
        <div className="landing-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <p className="section-kicker gold">How it works</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">From hello to all done</h2>
          </div>
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n} className="rounded-xl border border-white/15 bg-white/5 p-6">
                <span className="brand-font grid h-11 w-11 place-items-center rounded-full bg-[var(--theme-color2)] text-xl font-bold text-[var(--theme-color)]">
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
      <section className="bg-white py-16 sm:py-20">
        <div className="landing-wrap grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="section-kicker">Patient communication</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">English or Kiswahili — one tap</h2>
            <p className="mt-4 text-lg text-[var(--body-text-color)]">
              Staff can switch the whole desk between English and Kiswahili, and every patient
              message is ready in the language the patient prefers.
            </p>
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
      <section className="bg-[var(--theme-bg-light)] py-16 sm:py-20">
        <div className="landing-wrap">
          <div className="mx-auto max-w-2xl text-center">
            <p className="section-kicker">Who it helps</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">Quality support for every role</h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((a) => (
              <div key={a.title} className="panel p-6">
                <h3 className="text-xl text-[var(--theme-color)]">{a.title}</h3>
                <p className="mt-2 text-[var(--body-text-color)]">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-16 sm:py-20">
        <div className="landing-wrap">
          <div className="cta-band rounded-[20px] px-8 py-14 text-center text-white sm:px-14">
            <h2 className="text-3xl sm:text-4xl">See it for yourself</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/80">
              The demo is loaded with sample patients. Confirm a booking, follow up a camp referral —
              nothing you do affects real hospital data.
            </p>
            <Link href="/dashboard" className="btn btn-primary btn-lg mt-8">
              Open the Ops Desk
            </Link>
          </div>
        </div>
      </section>

      {/* Hospital-style footer */}
      <footer className="site-footer">
        <div className="landing-wrap grid gap-10 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <BrandMark href="/" light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              Our commitment to exceptional care is reflected in round-the-clock services — Ops Desk
              helps the team keep every patient request owned.
            </p>
          </div>
          <div>
            <h4 className="mb-4 font-bold uppercase tracking-wide text-[var(--theme-color2)]">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/dashboard">Ops Desk</Link>
              </li>
              <li>
                <Link href="/bookings">Bookings</Link>
              </li>
              <li>
                <Link href="/camps">Camp follow-up</Link>
              </li>
              <li>
                <Link href="/results">Results</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-bold uppercase tracking-wide text-[var(--theme-color2)]">
              Contact
            </h4>
            <ul className="space-y-2 text-sm text-white/85">
              <li>Pangani, Muranga Road</li>
              <li>
                <a href="mailto:info@gnrsh.co.ke">info@gnrsh.co.ke</a>
              </li>
              <li>
                <a href="tel:+254709157000">0709 157 000 / 0722 023 884</a>
              </li>
              <li>
                <a href="https://gurunanakhospital.co.ke/" target="_blank" rel="noreferrer">
                  gurunanakhospital.co.ke
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="landing-wrap flex flex-wrap items-center justify-between gap-3 py-4 text-xs text-white/70">
            <p>© Copyright Guru Nanak Ramgarhia Sikh Hospital · Ops Desk demo</p>
            <p>English & Kiswahili</p>
          </div>
        </div>
      </footer>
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
      <p className="mt-3 text-[var(--color-dark)]">{text}</p>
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
    info: "bg-[var(--mint)] text-[var(--theme-color)]",
    danger: "bg-[#fde8e5] text-[var(--coral)]",
    warn: "bg-[#fff1df] text-[#8a5200]",
  };

  return (
    <div className="relative animate-rise-delay">
      <div className="panel relative p-5 sm:p-6" aria-label="Example of the Ops Desk board">
        <div className="flex items-center justify-between">
          <p className="brand-font text-lg text-[var(--theme-color)]">Today at the desk</p>
          <span className="pill bg-[var(--theme-color2)] text-[var(--theme-color)]">Live demo</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            ["5", "Open bookings"],
            ["4", "Waiting after camp"],
            ["2", "Stuck results"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-lg bg-[var(--theme-bg-light)] p-3">
              <p className="brand-font text-3xl text-[var(--theme-color)]">{v}</p>
              <p className="mt-1 text-xs font-semibold text-[var(--muted)]">{l}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-[var(--color-dark)]">{r.name}</p>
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
      <div className="panel float-card absolute -bottom-5 -left-3 hidden max-w-[240px] p-4 sm:block">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ok)]">Booking confirmed</p>
        <p className="mt-1 text-sm text-[var(--color-dark)]">SMS sent to Wanjiru in Kiswahili</p>
      </div>
    </div>
  );
}
