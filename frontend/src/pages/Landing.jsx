import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const CHANNELS = [
  { label: "Pulse", unit: "bpm", value: "72", color: "#16A34A", key: "pulse" },
  { label: "Blood pressure", unit: "mmHg", value: "118/76", color: "#E11D48", key: "bp" },
  { label: "SpO₂", unit: "%", value: "98", color: "#0891B2", key: "spo2" },
  { label: "Resp. rate", unit: "/min", value: "16", color: "#D97706", key: "resp" },
  { label: "Temperature", unit: "°C", value: "36.8", color: "#7C3AED", key: "temp" },
];

const SLIDES = [
  {
    image: "/images/ward-team.jpg",
    alt: "A nurse checking a patient's chart in a bright hospital ward",
    eyebrow: "Care that stays connected",
    title: "More time for the people who matter.",
  },
  {
    image: "/images/clinical-rounds.jpg",
    alt: "A doctor and nurse reviewing a patient's bedside monitor together",
    eyebrow: "One team, one clear picture",
    title: "Confident decisions start at the bedside.",
  },
  {
    image: "/images/patient-care.jpg",
    alt: "A nurse speaking reassuringly with a patient in a hospital room",
    eyebrow: "Every reading tells a story",
    title: "See the person behind the numbers.",
  },
];

const FEATURES = [
  {
    number: "01",
    title: "Capture the full picture",
    text: "Record all five vital signs together and keep each patient's observations in one clear timeline.",
    icon: "pulse",
  },
  {
    number: "02",
    title: "Spot change sooner",
    text: "Early warning scores and live threshold alerts help bring attention to readings that need a closer look.",
    icon: "alert",
  },
  {
    number: "03",
    title: "Make handover easier",
    text: "Bring patient status, recent observations, and reports together for a more informed shift handover.",
    icon: "report",
  },
];

export default function Landing() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-ink">
        <span className="font-mono text-sm text-slate-400">Loading VitalCare…</span>
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Hero />

      <section className="bg-white px-6 py-7 sm:px-10 border-b border-slate-200">
        <div className="max-w-6xl mx-auto grid grid-cols-2 gap-5 sm:grid-cols-4 sm:gap-8">
          <Metric value="5" label="vital sign channels" />
          <Metric value="1 view" label="for the whole ward" />
          <Metric value="Live" label="alerts when readings change" />
          <Metric value="Clear" label="handover-ready reports" />
        </div>
      </section>

      <section id="features" className="scroll-mt-8 px-6 py-20 sm:px-10 sm:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">A calmer way to monitor</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">Good care is built on a clear picture.</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">VitalCare helps nurses and student nurses bring bedside observations, patient context, and next steps into one straightforward workflow.</p>
          </div>

          <div className="mt-11 grid gap-4 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <article key={feature.number} className="group rounded-xl border border-slate-200 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
                    <FeatureIcon name={feature.icon} />
                  </span>
                  <span className="font-mono text-xs text-slate-400">{feature.number}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-ink">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-20 sm:px-10 sm:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">Five channels. One ward view.</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Every vital, in its place.</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">Familiar, easy-to-scan readouts make it simpler to follow the details that matter during a busy shift.</p>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CHANNELS.map((channel) => (
              <div key={channel.key} className="relative overflow-hidden rounded-lg border border-slate-200 bg-paper p-4">
                <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: channel.color }} />
                <p className="pl-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">{channel.label}</p>
                <div className="mt-1 flex items-baseline gap-1.5 pl-1">
                  <span className="readout text-2xl font-semibold text-ink">{channel.value}</span>
                  <span className="font-mono text-xs text-slate-400">{channel.unit}</span>
                </div>
                <svg viewBox="0 0 100 20" className="mt-3 h-5 w-full" preserveAspectRatio="none" aria-hidden="true">
                  <polyline className="trace-line" points="0,14 10,14 16,4 22,16 28,10 40,10 46,3 52,14 64,14 70,8 76,14 100,14" fill="none" stroke={channel.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
                </svg>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">Illustrative readings shown. VitalCare supports clinical teams and does not replace professional judgement.</p>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 px-6 py-20 sm:px-10 sm:py-24">
        <div className="max-w-6xl mx-auto grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">From reading to response</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink">One simple rhythm for every round.</h2>
            <p className="mt-4 text-slate-600 leading-relaxed">Less switching between tools. More clarity about what has been recorded and what may need attention.</p>
            <Link to="/register" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-cyan-800 hover:text-cyan-950">
              See how VitalCare works <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ol className="divide-y divide-slate-200 border-y border-slate-200">
            <Step number="1" title="Add your patient" text="Keep essential patient details organised for your ward." />
            <Step number="2" title="Record observations" text="Log the five key vital signs and see the latest readings together." />
            <Step number="3" title="Review and respond" text="Use scores, alerts, and reports to support timely clinical follow-up." />
          </ol>
        </div>
      </section>

      <section className="bg-ink px-6 py-16 sm:px-10 sm:py-20">
        <div className="max-w-6xl mx-auto flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Make every observation count</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-white">Bring a little more clarity to your next shift.</h2>
            <p className="mt-3 text-sm text-slate-400">Create an account as a nurse or student nurse.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex items-center justify-center rounded-md bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500">Create your account</Link>
            <Link to="/login" className="inline-flex items-center justify-center rounded-md border border-slate-600 px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-slate-400 hover:text-white">Sign in</Link>
          </div>
        </div>
      </section>

      <footer className="bg-ink px-6 py-6 sm:px-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center gap-2 text-slate-300" aria-label="VitalCare home">
            <span className="h-2 w-2 rounded-full bg-trace-pulse" />
            <span className="font-mono">VitalCare</span>
          </Link>
          <p>© {new Date().getFullYear()} VitalCare. For clinical use under qualified supervision.</p>
        </div>
      </footer>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-cyan-700/15 blur-3xl" />
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
        <Link to="/" className="flex items-center gap-2.5" aria-label="VitalCare home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-700 font-mono text-sm font-semibold text-white">V</span>
          <span className="font-mono text-sm tracking-wide text-white">VitalCare</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          <a href="#features" className="text-sm text-slate-300 transition hover:text-white">Features</a>
          <a href="#how-it-works" className="text-sm text-slate-300 transition hover:text-white">How it works</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/login" className="px-2 py-2 text-sm text-slate-300 transition hover:text-white sm:px-3">Sign in</Link>
          <Link to="/register" className="rounded-md bg-white px-3.5 py-2.5 text-sm font-semibold text-ink transition hover:bg-cyan-50 sm:px-4">Get started</Link>
        </div>
      </header>

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-6 pb-16 pt-8 sm:px-10 sm:pb-20 sm:pt-12 lg:min-h-[610px] lg:grid-cols-[0.87fr_1.13fr] lg:gap-10 lg:py-14">
        <div className="landing-fade-in max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Thoughtful tools for everyday clinical care
          </div>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">A clearer picture of every patient.</h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg">Bring vital signs, patient observations, and timely alerts together — so nurses can focus on the care in front of them.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-md bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-500">Create account <span aria-hidden="true">→</span></Link>
            <a href="#features" className="inline-flex items-center rounded-md border border-white/15 px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-white/40 hover:text-white">Explore VitalCare</a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
            <span className="flex items-center gap-2"><CheckMark /> Built for ward workflows</span>
            <span className="flex items-center gap-2"><CheckMark /> Clear, quick-to-scan views</span>
          </div>
        </div>
        <div className="landing-fade-in-delay min-w-0">
          <ImageCarousel />
        </div>
      </div>
      <svg className="absolute bottom-0 left-0 h-12 w-full opacity-30" viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true">
        <polyline className="landing-sweep" points="0,25 80,25 95,8 110,40 125,25 310,25 326,16 342,34 358,25 550,25 566,5 582,42 598,25 800,25 816,17 832,33 848,25 1200,25" fill="none" stroke="#22c55e" strokeWidth="1.5" />
      </svg>
    </section>
  );
}

function ImageCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % SLIDES.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const showSlide = (index) => setActive((index + SLIDES.length) % SLIDES.length);
  const slide = SLIDES[active];

  return (
    <div
      className="relative mx-auto w-full max-w-[650px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      aria-roledescription="carousel"
      aria-label="A look inside the VitalCare experience"
    >
      <div className="relative aspect-[1.08/1] overflow-hidden rounded-2xl border border-white/10 bg-slate-800 shadow-2xl sm:aspect-[1.25/1]">
        {SLIDES.map((item, index) => (
          <img
            key={item.image}
            src={item.image}
            alt={item.alt}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${index === active ? "opacity-100" : "opacity-0"}`}
            aria-hidden={index !== active}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/15 to-ink/10" />
        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-ink/65 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur sm:left-6 sm:top-6">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> {slide.eyebrow}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 pb-24 sm:p-7 sm:pb-28">
          <p className="max-w-sm text-2xl font-semibold leading-tight text-white sm:text-3xl">{slide.title}</p>
        </div>
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 sm:bottom-6 sm:left-6 sm:right-6">
          <div className="flex items-center gap-2" role="group" aria-label="Choose carousel slide">
            {SLIDES.map((item, index) => (
              <button key={item.image} type="button" onClick={() => showSlide(index)} aria-label={`Show slide ${index + 1}: ${item.eyebrow}`} aria-pressed={index === active} className={`h-2 rounded-full transition-all ${index === active ? "w-7 bg-white" : "w-2 bg-white/55 hover:bg-white"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <CarouselButton label="Previous image" onClick={() => showSlide(active - 1)}>←</CarouselButton>
            <CarouselButton label="Next image" onClick={() => showSlide(active + 1)}>→</CarouselButton>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-7 ml-auto mr-4 w-[min(92%,360px)] rounded-xl border border-slate-200/80 bg-white p-4 text-ink shadow-xl sm:mr-7 sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Ward snapshot</p>
            <p className="mt-1 text-xs text-slate-500">Example patient reading</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">In range</span>
        </div>
        <div className="mt-3 grid grid-cols-3 divide-x divide-slate-100">
          <Snapshot value="72" label="Pulse" unit="bpm" color="text-emerald-600" />
          <Snapshot value="98" label="SpO₂" unit="%" color="text-cyan-700" />
          <Snapshot value="1" label="EWS" unit="score" color="text-amber-600" />
        </div>
      </div>
    </div>
  );
}

function Metric({ value, label }) {
  return <div className="border-l-2 border-cyan-600 pl-3"><p className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{value}</p><p className="mt-0.5 text-xs leading-relaxed text-slate-500 sm:text-sm">{label}</p></div>;
}

function Snapshot({ value, label, unit, color }) {
  return <div className="px-3 first:pl-0 last:pr-0"><p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p><p className={`readout mt-0.5 text-xl font-semibold ${color}`}>{value}<span className="ml-1 font-sans text-[9px] font-normal text-slate-400">{unit}</span></p></div>;
}

function Step({ number, title, text }) {
  return <li className="flex gap-5 py-5 first:pt-6 last:pb-6"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-200 bg-cyan-50 font-mono text-sm font-semibold text-cyan-800">{number}</span><div><h3 className="font-semibold text-ink">{title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p></div></li>;
}

function FeatureIcon({ name }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", className: "h-5 w-5", "aria-hidden": true };
  if (name === "pulse") return <svg {...common}><path d="M3 12h4l2.3-6 4.4 12 2.3-6H21" /></svg>;
  if (name === "alert") return <svg {...common}><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4m0 3h.01" /></svg>;
  return <svg {...common}><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5M9 13h6m-6 4h6" /></svg>;
}

function CheckMark() {
  return <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3.2 3.2L13 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function CarouselButton({ label, onClick, children }) {
  return <button type="button" onClick={onClick} aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-ink/45 text-lg text-white backdrop-blur transition hover:bg-white hover:text-ink">{children}</button>;
}
