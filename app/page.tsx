"use client";

/**
 * Homepage — corporate "Recruit · Develop · Grow" design (previously /v2).
 * The previous homepage is kept, unrouted, in app/_v1; /v1 redirects here.
 *
 * Self-contained: renders as a full-screen scroll layer above the global
 * Navbar/Footer.
 * - Smooth (inertia) scrolling via Lenis on that layer
 * - Entrance / hover / scroll-linked animations via framer-motion
 * - All colors are scoped CSS variables defined on the wrapper (`theme`)
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Image from "next/image";
import Lenis from "lenis";
import emailjs from "@emailjs/browser";
import Footer from "@/components/Footer";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Code2,
  Eye,
  Globe,
  GraduationCap,
  LifeBuoy,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plug,
  Search,
  Shield,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Workflow,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Theme & data                                                        */
/* ------------------------------------------------------------------ */

const theme = {
  "--v2-primary": "#0a4fd6",
  "--v2-primary-hover": "#083fae",
  "--v2-sky": "#3b82f6",
  "--v2-navy": "#0b2a6f",
  "--v2-navy-deep": "#071d4f",
  "--v2-ink": "#0f1f3d",
  "--v2-muted": "#5b6b86",
  "--v2-line": "#e3e9f4",
  "--v2-soft": "#f4f7fd",
  // Recolor the shared Footer to match this page
  "--charcoal": "#071d4f",
  "--accent-color": "#60a5fa",
} as CSSProperties;

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HEADER_OFFSET = 0; // sections use scroll-mt-16, which Lenis already respects

const navLinks = [
  { label: "Home", id: "home" },
  { label: "About Us", id: "about" },
  { label: "Services", id: "services" },
  { label: "Solutions", id: "solutions" },
  { label: "Contact", id: "contact" },
];

const services = [
  { icon: UserCheck, title: "Talent Acquisition", desc: "We source, screen and shortlist candidates, so you only meet the ones worth your time." },
  { icon: Wallet, title: "HRMS & Payroll", desc: "Payroll, leave, attendance and compliance, handled in one system." },
  { icon: Code2, title: "Software Development", desc: "Web and business applications built around how your team works." },
  { icon: Users, title: "Staff Augmentation", desc: "Add skilled people to your team for as long as the project needs them." },
  { icon: Target, title: "RPO Services", desc: "Hand us part or all of your recruitment process, and we run it for you." },
  { icon: GraduationCap, title: "Skill Development", desc: "Practical training for new hires and for teams learning something new." },
];

const offerings = [
  { title: "Executive Search", desc: "Discreet searches for senior and C-level roles." },
  { title: "Permanent Staffing", desc: "Full-time hires, from the first brief to the joining date." },
  { title: "Contract Staffing", desc: "People for fixed-term projects, busy periods and cover." },
  { title: "Recruitment Process Outsourcing", desc: "Our recruiters work as an extension of your HR team." },
  { title: "HRMS & ATS Platform", desc: "Track applicants and manage employees in the same place." },
  { title: "Custom Development", desc: "Software for the jobs off-the-shelf tools don't cover." },
];

const whyUs = [
  "Recruiters who know your industry",
  "Candidates in India and abroad",
  "Hiring and software under one roof",
  "Clear communication at every stage",
  "We stay involved after the hire",
];

const features = [
  { icon: Workflow, title: "Talent Pipeline Management", desc: "See where every candidate stands and what needs to happen next." },
  { icon: BarChart3, title: "Analytics & Reporting", desc: "Reports on hiring, headcount and where your candidates come from." },
  { icon: LifeBuoy, title: "Employee Portal", desc: "Employees can check payslips, leave and their own details themselves." },
  { icon: Plug, title: "Integrations", desc: "Connects with the tools you already use." },
];

/* ------------------------------------------------------------------ */
/* Scroll context (Lenis + scroll container)                           */
/* ------------------------------------------------------------------ */

type ScrollApi = {
  containerRef: RefObject<HTMLDivElement>;
  scrollTo: (target: string | number) => void;
};
const ScrollCtx = createContext<ScrollApi | null>(null);
const useScrollApi = () => {
  const ctx = useContext(ScrollCtx);
  if (!ctx) throw new Error("useScrollApi must be used inside V2Page");
  return ctx;
};

/* ------------------------------------------------------------------ */
/* Animation helpers                                                   */
/* ------------------------------------------------------------------ */

const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

function Reveal({
  children,
  delay = 0,
  y = 28,
  x = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up from 0 when scrolled into view. Accepts values like "15K+". */
function Counter({ value }: { value: string }) {
  const match = value.match(/^(\d+)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : value;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, target, {
      duration: 1.8,
      ease: EASE,
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, target]);
  return (
    <span ref={ref} className="tabular-nums">
      {n}
      {suffix}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Layout pieces                                                       */
/* ------------------------------------------------------------------ */

function Logo() {
  const { scrollTo } = useScrollApi();
  return (
    <button onClick={() => scrollTo(0)} className="flex items-center gap-2.5 text-left">
      <Image src="/images/logo_vt.png" alt="VAGSTECH" width={36} height={36} className="h-9 w-9 object-contain" />
      <span className="leading-tight">
        <span className="block font-extrabold tracking-wide text-lg text-[var(--v2-navy)]">
          VAGSTECH
        </span>
        <span className="block text-[10px] tracking-wider text-[var(--v2-muted)]">
          Recruit · Develop · Grow
        </span>
      </span>
    </button>
  );
}

function useActiveSection() {
  const { containerRef } = useScrollApi();
  const [active, setActive] = useState("home");
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { root, rootMargin: "-45% 0px -50% 0px" },
    );
    navLinks.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [containerRef]);
  return active;
}

function V2Navbar() {
  const { containerRef, scrollTo } = useScrollApi();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection();
  const { scrollY, scrollYProgress } = useScroll({ container: containerRef, layoutEffect: false });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  const go = (id: string) => {
    setOpen(false);
    scrollTo(`#${id}`);
  };

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.7, ease: EASE }}
      className={`sticky top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        scrolled
          ? "bg-white/80 backdrop-blur-xl shadow-[0_8px_30px_-12px_rgba(11,42,111,0.25)]"
          : "bg-white border-b border-[var(--v2-line)]"
      }`}
    >
      <div className={`max-w-7xl mx-auto px-5 lg:px-8 flex items-center justify-between transition-all duration-300 ${scrolled ? "h-14" : "h-[72px]"}`}>
        <Logo />
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((l) => (
            <button
              key={l.id}
              onClick={() => go(l.id)}
              aria-current={active === l.id ? "true" : undefined}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                active === l.id ? "text-[var(--v2-primary)]" : "text-[var(--v2-ink)] hover:text-[var(--v2-primary)]"
              }`}
            >
              {l.label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => go("contact")}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[var(--v2-navy)] hover:bg-[var(--v2-primary)] text-white text-sm font-semibold px-5 py-2.5 transition-colors shadow-lg shadow-blue-900/20"
          >
            Get Started <ArrowRight size={15} />
          </motion.button>
          <button onClick={() => setOpen(!open)} className="lg:hidden p-2 text-[var(--v2-navy)]" aria-label="Toggle menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Scroll progress */}
      <motion.div
        style={{ scaleX: progress }}
        className="absolute left-0 right-0 bottom-0 h-[3px] origin-left bg-gradient-to-r from-[var(--v2-primary)] via-[var(--v2-sky)] to-[var(--v2-navy)]"
      />

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="lg:hidden absolute inset-x-0 top-full overflow-hidden border-t border-[var(--v2-line)] bg-white shadow-xl shadow-blue-900/10"
          >
            <div className="px-5 py-3 flex flex-col">
              {navLinks.map((l, i) => (
                <motion.button
                  key={l.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                  onClick={() => go(l.id)}
                  className={`py-3 text-left text-sm font-medium ${active === l.id ? "text-[var(--v2-primary)]" : "text-[var(--v2-ink)]"}`}
                >
                  {l.label}
                </motion.button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function BackToTop() {
  const { containerRef, scrollTo } = useScrollApi();
  const { scrollY } = useScroll({ container: containerRef, layoutEffect: false });
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 700));
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          whileHover={{ y: -4 }}
          onClick={() => scrollTo(0)}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-[110] h-12 w-12 rounded-full bg-[var(--v2-navy)] text-white shadow-xl shadow-blue-900/30 flex items-center justify-center hover:bg-[var(--v2-primary)] transition-colors"
        >
          <ArrowUp size={20} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

const heroLines = ["Hire good people.", "Give them", "good software."];

function Hero() {
  const { containerRef, scrollTo } = useScrollApi();
  const { scrollY } = useScroll({ container: containerRef, layoutEffect: false });
  const bgY = useTransform(scrollY, [0, 900], [0, 260]);
  const bgScale = useTransform(scrollY, [0, 900], [1.08, 1.2]);
  const textY = useTransform(scrollY, [0, 700], [0, -80]);
  const textOpacity = useTransform(scrollY, [0, 500], [1, 0.2]);

  return (
    <section id="home" className="scroll-mt-16 relative overflow-hidden bg-[var(--v2-navy-deep)] min-h-[88vh] flex items-center">
      <motion.div style={{ y: bgY, scale: bgScale }} className="absolute inset-0">
        <Image
          src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1800&q=80"
          alt="Team collaborating"
          fill
          priority
          className="object-cover object-center"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--v2-navy-deep)] via-[var(--v2-navy-deep)]/85 to-[var(--v2-navy-deep)]/10" />

      <motion.div style={{ y: textY, opacity: textOpacity }} className="relative w-full max-w-7xl mx-auto px-5 lg:px-8 py-24">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.05]">
            {heroLines.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.45 + i * 0.12, duration: 0.9, ease: EASE }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7, ease: EASE }}
            className="mt-6 text-blue-100/90 text-lg leading-relaxed max-w-xl"
          >
            We recruit for growing companies, run their HR and payroll, and build the software their teams
            work with.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.7, ease: EASE }}
            className="mt-9 flex flex-wrap gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => scrollTo("#contact")}
              className="group inline-flex items-center gap-2 rounded-lg bg-white text-[var(--v2-navy)] font-semibold px-7 py-3.5 shadow-xl shadow-black/20"
            >
              Talk to us <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => scrollTo("#services")}
              className="group inline-flex items-center gap-2 rounded-lg border border-white/50 text-white font-semibold px-7 py-3.5 backdrop-blur hover:bg-white/10 transition-colors"
            >
              See our services <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </motion.button>
          </motion.div>
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="hidden xl:block absolute right-16 top-1/2 -translate-y-1/2 space-y-5">
        {[
          { icon: TrendingUp, value: "15K+", label: "People placed", delay: 1.2 },
          { icon: Users, value: "500+", label: "Clients", delay: 1.4 },
        ].map(({ icon: Icon, value, label, delay }) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay, duration: 0.8, ease: EASE }}
          >
            <div
              className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl px-5 py-4 shadow-2xl"
            >
              <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white"><Counter value={value} /></p>
                <p className="text-xs text-blue-100">{label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Scroll cue */}
      <motion.button
        onClick={() => scrollTo("#services-core")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-blue-100/80 text-xs"
        aria-label="Scroll down"
      >
        <span className="h-10 w-6 rounded-full border-2 border-white/40 flex justify-center pt-1.5">
          <motion.span
            className="h-2 w-1 rounded-full bg-white"
            animate={{ y: [0, 14, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
        Scroll
      </motion.button>
    </section>
  );
}

function ServiceCard({ icon: Icon, title, desc }: { icon: typeof Users; title: string; desc: string }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group relative overflow-hidden rounded-2xl border border-[var(--v2-line)] bg-white p-7 hover:shadow-2xl hover:shadow-blue-900/10 hover:border-[var(--v2-primary)]/30 transition-[box-shadow,border-color] duration-300"
    >
      {/* sweep highlight */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[var(--v2-primary)] to-[var(--v2-sky)] transition-transform duration-500 group-hover:scale-x-100" />
      <div className="h-14 w-14 rounded-xl bg-blue-50 flex items-center justify-center transition-all duration-300 group-hover:bg-[var(--v2-primary)] group-hover:rotate-6 group-hover:scale-110">
        <Icon className="h-7 w-7 text-[var(--v2-primary)] transition-colors duration-300 group-hover:text-white" strokeWidth={1.7} />
      </div>
      <h3 className="mt-6 text-lg font-semibold text-[var(--v2-ink)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--v2-muted)] leading-relaxed">{desc}</p>
      <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-[var(--v2-navy)]">
        <span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 group-hover:max-w-[90px]">Learn more</span>
        <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </motion.div>
  );
}

function CoreServices() {
  return (
    <section id="services-core" className="scroll-mt-16 bg-[var(--v2-soft)]">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-24">
        <Reveal className="max-w-2xl mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-[var(--v2-navy)]">What we do</h2>
        </Reveal>
        <Stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s) => <ServiceCard key={s.title} {...s} />)}
        </Stagger>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="bg-white scroll-mt-16">
      {/* Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-white via-white to-blue-100">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-24 grid lg:grid-cols-2 gap-12 items-center">
          <Reveal x={-40} y={0}>
            <h2 className="text-3xl md:text-5xl font-bold text-[var(--v2-navy)] leading-tight">
              We hire people and build software
            </h2>
            <p className="mt-6 text-[var(--v2-muted)] leading-relaxed max-w-lg">
              VAGSTECH is a recruitment and software company based in Hyderabad. We help businesses hire, look after
              the HR work that follows, and train people for the roles they are moving into.
            </p>
          </Reveal>
          <motion.div
            initial={{ opacity: 0, scale: 0.92, clipPath: "inset(10% 10% 10% 10% round 24px)" }}
            whileInView={{ opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 24px)" }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.1, ease: EASE }}
            className="relative h-72 lg:h-96 rounded-3xl overflow-hidden shadow-2xl shadow-blue-900/20"
          >
            <Image
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80"
              alt="Office building"
              fill
              className="object-cover transition-transform duration-[1500ms] hover:scale-105"
            />
            <div className="absolute bottom-5 left-5 rounded-xl bg-white/90 backdrop-blur px-4 py-3 shadow-lg">
              <p className="text-xs text-[var(--v2-muted)]">Operating in</p>
              <p className="text-lg font-bold text-[var(--v2-navy)]"><Counter value="28+" /> countries</p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Mission / Vision / Why */}
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-20 grid lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2">
          <Reveal>
            <h3 className="text-2xl font-bold text-[var(--v2-navy)] mb-8">What we are working towards</h3>
          </Reveal>
          <Stagger className="grid sm:grid-cols-2 gap-6">
            {[
              { icon: Shield, title: "Our Mission", text: "To help businesses grow by finding them the right people and giving those people good tools." },
              { icon: Eye, title: "Our Vision", text: "To be the company businesses around the world call first for recruitment, HR and training." },
            ].map(({ icon: Icon, title, text }) => (
              <motion.div
                key={title}
                variants={fadeUp}
                className="rounded-lg border border-[var(--v2-line)] p-7"
              >
                <Icon className="h-6 w-6 text-[var(--v2-primary)]" strokeWidth={1.6} />
                <h4 className="mt-5 font-semibold text-[var(--v2-ink)]">{title}</h4>
                <p className="mt-2 text-sm text-[var(--v2-muted)] leading-relaxed">{text}</p>
              </motion.div>
            ))}
          </Stagger>
        </div>
        <div className="lg:border-l lg:border-[var(--v2-line)] lg:pl-10">
          <Reveal>
            <h3 className="text-lg font-bold text-[var(--v2-navy)] mb-5">Why clients work with us</h3>
          </Reveal>
          <motion.ul variants={staggerParent} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }} className="space-y-4">
            {whyUs.map((w) => (
              <motion.li
                key={w}
                variants={{ hidden: { opacity: 0, x: 24 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}
                className="flex items-center gap-3 text-sm text-[var(--v2-ink)]"
              >
                <CheckCircle2 className="h-5 w-5 text-[var(--v2-primary)] shrink-0" /> {w}
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="bg-white scroll-mt-16">
      <div className="relative overflow-hidden bg-gradient-to-r from-white via-[var(--v2-soft)] to-blue-100">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-24 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <Reveal className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-bold text-[var(--v2-navy)] leading-tight">
              Recruitment, HR and development services
            </h2>
            <p className="mt-6 text-[var(--v2-muted)] leading-relaxed">
              Use us for a single hire, a whole department or a software project.
            </p>
          </Reveal>
        </div>
      </div>
      <Stagger className="max-w-7xl mx-auto px-5 lg:px-8 py-20 grid md:grid-cols-2 gap-x-16">
        {offerings.map((s) => (
          <motion.div key={s.title} variants={fadeUp} className="border-t border-[var(--v2-line)] py-6">
            <h3 className="text-lg font-semibold text-[var(--v2-ink)]">{s.title}</h3>
            <p className="mt-1.5 text-[var(--v2-muted)] leading-relaxed">{s.desc}</p>
          </motion.div>
        ))}
      </Stagger>
    </section>
  );
}

function DashboardMock() {
  const card = "rounded-md bg-white p-2 border border-[var(--v2-line)]";
  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotateX: 18 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 1.1, ease: EASE }}
      style={{ transformPerspective: 1200 }}
    >
      <div className="relative">
        <div className="rounded-t-2xl border-[10px] border-b-0 border-slate-800 bg-white shadow-2xl overflow-hidden">
          <div className="flex text-[10px]">
            <aside className="hidden sm:block w-28 bg-[var(--v2-navy)] text-blue-100 p-3 space-y-2">
              <p className="font-bold text-white text-xs mb-3">VAGSTECH</p>
              {["Dashboard", "Candidates", "Jobs", "Analytics", "Settings"].map((m, i) => (
                <p key={m} className={`rounded px-2 py-1 ${i === 0 ? "bg-white/15 text-white" : ""}`}>{m}</p>
              ))}
            </aside>
            <div className="flex-1 p-4 bg-[var(--v2-soft)]">
              <p className="font-semibold text-[var(--v2-ink)] text-xs mb-3">Dashboard</p>
              <div className="grid grid-cols-3 gap-2">
                {[["Total Candidates", "1248"], ["Hired", "342"], ["Open Positions", "86"]].map(([k, v]) => (
                  <div key={k} className={card}>
                    <p className="text-[var(--v2-muted)]">{k}</p>
                    <p className="text-base font-bold text-[var(--v2-ink)]"><Counter value={v} /></p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 mt-2">
                <div className={`col-span-3 ${card}`}>
                  <p className="text-[var(--v2-muted)] mb-1">Hiring Pipeline</p>
                  <svg viewBox="0 0 120 50" className="w-full h-16">
                    <defs>
                      <linearGradient id="v2area" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#0a4fd6" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#0a4fd6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <motion.path
                      d="M0,40 L12,34 L24,38 L36,28 L48,30 L60,22 L72,26 L84,16 L96,19 L108,10 L120,6 L120,50 L0,50 Z"
                      fill="url(#v2area)"
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 1.2, duration: 0.8 }}
                    />
                    <motion.polyline
                      fill="none"
                      stroke="var(--v2-primary)"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points="0,40 12,34 24,38 36,28 48,30 60,22 72,26 84,16 96,19 108,10 120,6"
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.5, duration: 1.6, ease: "easeInOut" }}
                    />
                  </svg>
                </div>
                <div className={`col-span-2 ${card}`}>
                  <p className="text-[var(--v2-muted)] mb-1">Source of Hire</p>
                  <div className="flex items-center gap-2">
                    <motion.svg
                      viewBox="0 0 36 36"
                      className="w-14 h-14"
                      initial={{ rotate: -200, scale: 0.5, opacity: 0 }}
                      whileInView={{ rotate: -90, scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.7, duration: 1.2, ease: EASE }}
                    >
                      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--v2-line)" strokeWidth="6" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--v2-navy)" strokeWidth="6" strokeDasharray="40 88" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="var(--v2-primary)" strokeWidth="6" strokeDasharray="28 88" strokeDashoffset="-40" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#9db3dc" strokeWidth="6" strokeDasharray="14 88" strokeDashoffset="-68" />
                    </motion.svg>
                    <div className="space-y-0.5 text-[var(--v2-muted)]">
                      <p>Job Sites</p><p>Referral</p><p>Career Site</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className={`mt-2 ${card}`}>
                <p className="text-[var(--v2-muted)] mb-1">Recent Activity</p>
                {[["Software Engineer", "Interview Scheduled", "2h ago"], ["Product Manager", "Offer Extended", "5h ago"], ["UI/UX Designer", "Hired", "1d ago"]].map(([a, b, c], i) => (
                  <motion.div
                    key={a}
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 1 + i * 0.15 }}
                    className="flex justify-between py-0.5 border-t border-[var(--v2-line)] first:border-0"
                  >
                    <span className="text-[var(--v2-ink)]">{a}</span>
                    <span className="text-[var(--v2-muted)]">{b}</span>
                    <span className="text-[var(--v2-muted)]">{c}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="h-3 bg-slate-300 rounded-b-xl -mx-6" />

      </div>
    </motion.div>
  );
}

function Solutions() {
  const { scrollTo } = useScrollApi();
  return (
    <section id="solutions" className="bg-[var(--v2-soft)] scroll-mt-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-24 grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <Reveal>
            <h2 className="text-3xl md:text-5xl font-bold text-[var(--v2-navy)] leading-tight">
              One system for hiring and HR
            </h2>
            <p className="mt-6 text-[var(--v2-muted)] leading-relaxed">
              Post jobs, follow candidates, manage employees and pull reports without switching between spreadsheets.
            </p>
          </Reveal>
          <Stagger className="mt-10 space-y-3">
            {features.map(({ icon: Icon, title, desc }) => (
              <motion.div
                key={title}
                variants={fadeUp}
                whileHover={{ x: 6 }}
                className="group flex gap-4 rounded-xl p-3 -mx-3 hover:bg-white hover:shadow-lg hover:shadow-blue-900/5 transition-[background-color,box-shadow]"
              >
                <div className="h-11 w-11 shrink-0 rounded-lg bg-white border border-[var(--v2-line)] flex items-center justify-center group-hover:bg-[var(--v2-primary)] group-hover:border-transparent transition-colors">
                  <Icon className="h-5 w-5 text-[var(--v2-primary)] group-hover:text-white transition-colors" />
                </div>
                <div>
                  <h4 className="font-semibold text-[var(--v2-ink)]">{title}</h4>
                  <p className="text-sm text-[var(--v2-muted)]">{desc}</p>
                </div>
              </motion.div>
            ))}
          </Stagger>
          <Reveal delay={0.2}>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => scrollTo("#contact")}
              className="group mt-10 inline-flex items-center gap-2 rounded-lg bg-[var(--v2-navy)] hover:bg-[var(--v2-primary)] text-white font-semibold px-7 py-3.5 transition-colors shadow-lg shadow-blue-900/20"
            >
              Request a Demo <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </motion.button>
          </Reveal>
        </div>
        <DashboardMock />
      </div>
    </section>
  );
}

function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const company = field("company");
    setStatus("sending");
    try {
      // Same EmailJS service/template as /contact. The template only has
      // from_email and message, so name and company go in the message body.
      await emailjs.send(
        "service_jc3eid8",
        "template_d9e1zfb",
        {
          from_email: field("email"),
          message: [
            `Name: ${field("name")}`,
            ...(company ? [`Company: ${company}`] : []),
            "",
            field("message"),
          ].join("\n"),
        },
        { publicKey: "fEQl5GrVjLKmB1eMF" },
      );
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };
  const input =
    "w-full rounded-lg border border-[var(--v2-line)] bg-white px-4 py-3 text-sm outline-none transition-all focus:border-[var(--v2-primary)] focus:ring-4 focus:ring-[var(--v2-primary)]/10";
  return (
    <section id="contact" className="scroll-mt-16">
      <div className="relative overflow-hidden bg-[var(--v2-navy-deep)]">
        <Image
          src="https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1800&q=80"
          alt="City skyline"
          fill
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent" />
        <Reveal className="relative max-w-7xl mx-auto px-5 lg:px-8 py-24">
          <h2 className="text-3xl md:text-5xl font-bold text-[var(--v2-navy)] leading-tight">
            Tell us what you need
          </h2>
          <p className="mt-5 text-[var(--v2-ink)]/80 max-w-md">
            Hiring, HR or a software project: send us a few details and we&apos;ll get back to you within 24 hours.
          </p>
        </Reveal>
      </div>

      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-20 grid lg:grid-cols-5 gap-10">
          <Reveal className="lg:col-span-3">
            <form onSubmit={onSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <label className="block">
                  <span className="text-sm font-medium text-[var(--v2-ink)]">Full Name *</span>
                  <input required name="name" className={`${input} mt-1.5`} placeholder="Enter your name" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-[var(--v2-ink)]">Email Address *</span>
                  <input required name="email" type="email" className={`${input} mt-1.5`} placeholder="Enter your email" />
                </label>
              </div>
              <label className="block">
                <span className="text-sm font-medium text-[var(--v2-ink)]">Company Name</span>
                <input name="company" className={`${input} mt-1.5`} placeholder="Enter your company" />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-[var(--v2-ink)]">Message *</span>
                <textarea required name="message" rows={5} className={`${input} mt-1.5 resize-none`} placeholder="How can we help you?" />
              </label>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={status === "sending"}
                className="disabled:opacity-60 disabled:cursor-not-allowed group w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--v2-navy)] hover:bg-[var(--v2-primary)] text-white font-semibold py-3.5 transition-colors shadow-lg shadow-blue-900/20"
              >
                {status === "sending" ? "Sending..." : "Send Message"} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </motion.button>
              <div aria-live="polite">
                {status === "sent" && (
                  <p className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
                    <CheckCircle2 size={16} className="shrink-0" /> Thanks, your message has been sent. We&apos;ll get back to you soon.
                  </p>
                )}
                {status === "error" && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                    Your message couldn&apos;t be sent. Please try again, or call us on +91 72072 76792.
                  </p>
                )}
              </div>
            </form>
          </Reveal>

          <Reveal className="lg:col-span-2" delay={0.15}>
            <aside className="rounded-2xl border border-[var(--v2-line)] p-6 shadow-xl shadow-blue-900/5">
              <h4 className="font-semibold text-[var(--v2-ink)] mb-4">Our Office</h4>
              <ul className="space-y-3 text-sm text-[var(--v2-muted)]">
                {[
                  { icon: MapPin, text: <>VAGSTECH IT SERVICES PRIVATE LIMITED<br />8-2-611/10, Road No 10, Banjara Hills,<br />Hyderabad, Telangana 500034</> },
                  { icon: Phone, text: "+91 72072 76792" },
                  { icon: Mail, text: "info@vagstech.com" },
                  { icon: Globe, text: "www.vagstech.com" },
                ].map(({ icon: Icon, text }, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="h-8 w-8 shrink-0 rounded-lg bg-blue-50 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-[var(--v2-primary)]" />
                    </span>
                    <span className="pt-1.5">{text}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-xl overflow-hidden border border-[var(--v2-line)]">
                <iframe
                  src="https://maps.google.com/maps?q=8-2-611/10+Road+No+10+Banjara+Hills+Hyderabad+Telangana+500034&output=embed&z=15"
                  className="block w-full h-56 border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="VAGSTECH office location"
                />
              </div>
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=8-2-611%2F10%2C+Road+No+10%2C+Banjara+Hills%2C+Hyderabad%2C+Telangana+500034"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[var(--v2-primary)] hover:underline"
              >
                Get Directions <ArrowRight size={14} />
              </a>
            </aside>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Smooth inertia scrolling on the full-screen layer
  useEffect(() => {
    const wrapper = containerRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ wrapper, content, lerp: 0.09, smoothWheel: true, autoRaf: true });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo = (target: string | number) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(target, { offset: target === 0 ? 0 : HEADER_OFFSET, duration: 1.4 });
      return;
    }
    // Fallback (reduced motion): native scroll
    if (typeof target === "number") containerRef.current?.scrollTo({ top: target });
    else document.querySelector(target)?.scrollIntoView();
  };

  return (
    <MotionConfig reducedMotion="user">
      <ScrollCtx.Provider value={{ containerRef, scrollTo }}>
        {/* Full-screen layer so the global Navbar/Footer stay untouched underneath. */}
        <div
          ref={containerRef}
          style={theme}
          className="fixed inset-0 z-[100] overflow-y-auto overflow-x-hidden bg-white font-sans text-[var(--v2-ink)] antialiased selection:bg-[var(--v2-primary)] selection:text-white"
        >
          <div ref={contentRef}>
            <V2Navbar />
            <Hero />
            <CoreServices />
            <About />
            <Services />
            <Solutions />
            <Contact />
            <Footer />
          </div>
          <BackToTop />
        </div>
      </ScrollCtx.Provider>
    </MotionConfig>
  );
}
