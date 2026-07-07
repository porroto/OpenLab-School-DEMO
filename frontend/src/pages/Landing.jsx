import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck, Sparkles, GraduationCap, Users, ArrowRight, CheckCircle2,
  Wallet, Beaker, Award, LineChart, School, ChevronRight, FolderHeart, LogIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
const startGoogleLogin = () => {
  const redirectUrl = window.location.origin + "/dashboard";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
};

const NavBar = () => {
  const { user } = useAuth();
  return (
  <header className="fixed top-0 inset-x-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
    <div className="max-w-7xl mx-auto flex items-center justify-between px-6 h-16">
      <a data-testid="brand-home" href="/" className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white">
          <Sparkles className="w-4 h-4" />
        </span>
        <span className="font-display font-bold text-lg tracking-tight text-slate-900">OpenLab</span>
        <span className="hidden sm:inline text-xs text-slate-500 ml-1">
          powered by <span className="font-mono-tag">S.A.T.</span>
        </span>
      </a>
      <nav className="hidden md:flex items-center gap-8 text-sm text-slate-600">
        <a href="#mission" className="hover:text-slate-900">Mission</a>
        <a href="#how" className="hover:text-slate-900">How it works</a>
        <a href="#sat" className="hover:text-slate-900">S.A.T. Protocol</a>
        <a href="#pilot" className="hover:text-slate-900">For Schools</a>
      </nav>
      <div className="flex items-center gap-3">
        {user ? (
          <Link to="/dashboard" data-testid="nav-launch-dashboard">
            <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white rounded-full">
              Open dashboard <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        ) : (
          <Button
            data-testid="nav-signin-btn"
            size="sm"
            onClick={startGoogleLogin}
            className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
          >
            <LogIn className="w-4 h-4 mr-1" /> Sign in with Google
          </Button>
        )}
      </div>
    </div>
  </header>
  );
};

const Hero = () => (
  <section className="relative pt-32 pb-24 overflow-hidden bg-[#0A192F] text-white">
    <div className="absolute inset-0 mesh-glow opacity-70" />
    <div className="absolute inset-0 grid-bg opacity-[0.08]" />
    <div className="relative max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center">
      <div className="lg:col-span-7 animate-in">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wider uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" />
          Now piloting with early schools
        </span>
        <h1 className="mt-6 font-display font-bold tracking-tight text-4xl sm:text-5xl lg:text-6xl leading-[1.05]">
          Recognize real learning.
          <br />
          <span className="text-sky-300">Verified for life.</span>
        </h1>
        <p className="mt-6 text-lg text-slate-300 max-w-xl leading-relaxed">
          OpenLab helps teachers award <strong className="text-white font-semibold">Smart Academic Tokens</strong> —
          tamper-proof badges that capture the projects, skills, and growth your students actually achieve.
          No crypto knowledge required.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            data-testid="hero-cta-primary"
            size="lg"
            onClick={startGoogleLogin}
            className="bg-white text-slate-900 hover:bg-slate-100 rounded-full px-6"
          >
            <LogIn className="w-4 h-4 mr-1.5" /> Sign in with Google
          </Button>
          <a href="#pilot" data-testid="hero-cta-secondary">
            <Button size="lg" variant="outline" className="rounded-full px-6 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
              Bring OpenLab to your school
            </Button>
          </a>
        </div>
        <div className="mt-10 flex items-center gap-6 text-sm text-slate-400">
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Classroom-first design</div>
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Privacy-safe by default</div>
        </div>
      </div>

      {/* Floating verified badge card */}
      <div className="lg:col-span-5 relative animate-in">
        <div className="relative mx-auto max-w-md">
          <div className="absolute -inset-6 rounded-[2rem] mesh-glow blur-2xl opacity-70" />
          <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] tracking-[0.2em] uppercase text-slate-300 font-bold">Smart Academic Token</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 bg-emerald-400/10 px-2 py-0.5 rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" /> Verified
              </span>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl badge-shine flex items-center justify-center text-slate-900 shadow-badge">
                <Beaker className="w-8 h-8" strokeWidth={2.2} />
              </div>
              <div>
                <div className="font-display font-semibold text-xl">STEM Project Builder</div>
                <div className="text-sm text-slate-300">Awarded to Maya Rivera · Grade 8</div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <div className="text-slate-400 uppercase tracking-wider text-[10px]">Issued by</div>
                <div className="text-white mt-1">Ms. Chen</div>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <div className="text-slate-400 uppercase tracking-wider text-[10px]">Issued on</div>
                <div className="text-white mt-1">Feb 12, 2026</div>
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-black/30 border border-white/10 p-3 font-mono-tag text-[11px] text-slate-300 flex items-center justify-between">
              <span>tx 0x7a3f5c...9b2c</span>
              <ShieldCheck className="w-4 h-4 text-sky-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const Mission = () => (
  <section id="mission" className="py-24 bg-white">
    <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-12 gap-10 items-start">
      <div className="md:col-span-4">
        <div className="text-xs tracking-[0.2em] uppercase font-bold text-slate-500">Mission</div>
        <h2 className="mt-3 font-display font-semibold text-3xl md:text-4xl text-slate-900 leading-tight">
          Grades tell you what.<br /> Badges tell you <em className="not-italic text-blue-600">how</em>.
        </h2>
      </div>
      <div className="md:col-span-8 space-y-6 text-slate-700 leading-relaxed text-lg">
        <p>
          Report cards summarize a semester. But real learning is granular — the moment a student
          debugs their code, presents a project, or mentors a peer. OpenLab captures those
          moments as verifiable academic credentials students carry for life.
        </p>
        <p>
          Every S.A.T. — Smart Academic Token — is issued by a real teacher, backed by real
          evidence, and recorded on an open, tamper-proof ledger. No hype. No speculation.
          Just recognition that finally sticks.
        </p>
      </div>
    </div>
  </section>
);

const HOW_STEPS = [
  { Icon: GraduationCap, title: "Teachers issue", body: "Pick a badge template, review evidence, click issue. One minute or less." },
  { Icon: Beaker, title: "Students collect", body: "Every badge lands in the student's academic wallet with a verifiable record." },
  { Icon: ShieldCheck, title: "Admins review", body: "School leaders see progress, teacher adoption, and program impact in real time." },
  { Icon: Users, title: "Families understand", body: "Parents see plain-language explanations of what their child actually learned." },
];

const HowItWorks = () => (
  <section id="how" className="py-24 bg-[#F1F5F9]">
    <div className="max-w-7xl mx-auto px-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div className="max-w-2xl">
          <div className="text-xs tracking-[0.2em] uppercase font-bold text-slate-500">How it works</div>
          <h2 className="mt-3 font-display font-semibold text-3xl md:text-4xl text-slate-900 leading-tight">
            A minute for teachers.<br />A lifetime credential for students.
          </h2>
        </div>
        <Link to="/dashboard">
          <Button data-testid="how-cta" variant="outline" className="rounded-full border-slate-300">
            See the flow <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </div>
      <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {HOW_STEPS.map(({ Icon, title, body }, i) => (
          <div
            key={title}
            className="relative rounded-2xl bg-white border border-slate-200 p-6 hover:border-blue-500 transition"
          >
            <span className="font-mono-tag text-xs text-slate-400">0{i + 1}</span>
            <div className="mt-4 w-11 h-11 rounded-xl bg-slate-900 text-white inline-flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <div className="mt-4 font-display font-semibold text-xl text-slate-900">{title}</div>
            <div className="mt-2 text-sm text-slate-600 leading-relaxed">{body}</div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const SATProtocol = () => (
  <section id="sat" className="py-24 bg-white">
    <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5">
        <div className="text-xs tracking-[0.2em] uppercase font-bold text-slate-500">The Protocol</div>
        <h2 className="mt-3 font-display font-semibold text-3xl md:text-4xl text-slate-900 leading-tight">
          <span className="font-mono-tag text-blue-600">S.A.T.</span> — Smart Academic Token
        </h2>
        <p className="mt-6 text-slate-700 text-lg leading-relaxed">
          S.A.T. is a <strong className="text-slate-900">credential protocol, not a financial product.</strong>
          Every badge carries evidence, an issuing teacher, and a permanent record — so credentials remain
          meaningful long after graduation.
        </p>
        <ul className="mt-8 space-y-4 text-slate-700">
          <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> <span><strong className="text-slate-900">Tamper-proof:</strong> a badge can&apos;t be forged or edited after issuing.</span></li>
          <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> <span><strong className="text-slate-900">Student-owned:</strong> credentials travel with the student, not the platform.</span></li>
          <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> <span><strong className="text-slate-900">Human-first:</strong> Web3 is under the hood — teachers never see a wallet unless they want to.</span></li>
        </ul>
      </div>
      <div className="lg:col-span-7">
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: FolderHeart, title: "OpenLab Portfolio", body: "Every student builds a learning portfolio that stores verified badges." },
            { icon: Beaker, title: "STEM Projects", body: "Recognize real prototyping, iteration, and reflection." },
            { icon: ShieldCheck, title: "Digital Literacy", body: "Award safe, ethical, and effective use of technology." },
            { icon: Award, title: "Community", body: "Peer collaboration, mentorship, and school citizenship." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-slate-200 p-6 hover:border-blue-500 transition">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div className="mt-4 font-display font-semibold text-lg text-slate-900">{title}</div>
              <div className="mt-1 text-sm text-slate-600">{body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

const PilotCTA = () => (
  <section id="pilot" className="py-24 bg-[#0A192F] text-white relative overflow-hidden">
    <div className="absolute inset-0 mesh-glow opacity-40" />
    <div className="relative max-w-5xl mx-auto px-6 text-center">
      <div className="text-xs tracking-[0.2em] uppercase font-bold text-sky-300">For schools & pilot partners</div>
      <h2 className="mt-4 font-display font-semibold text-3xl md:text-5xl leading-tight">
        Bring verifiable learning to your classroom.
      </h2>
      <p className="mt-5 text-slate-300 max-w-2xl mx-auto text-lg">
        We&apos;re onboarding a small cohort of early pilot schools this term. Teachers get free access,
        onboarding support, and direct input into the product.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/dashboard" data-testid="pilot-cta-primary">
          <Button size="lg" className="bg-white text-slate-900 hover:bg-slate-100 rounded-full px-6">
            Try the demo now <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
        <a
          data-testid="pilot-cta-email"
          href="mailto:partners@openlab.education?subject=OpenLab%20Pilot%20Interest"
        >
          <Button size="lg" variant="outline" className="rounded-full px-6 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <School className="w-4 h-4 mr-1.5" /> Join a pilot cohort
          </Button>
        </a>
      </div>
      <div className="mt-14 flex flex-wrap justify-center gap-8 text-sm text-slate-400">
        <div className="flex items-center gap-2"><LineChart className="w-4 h-4" /> Admin impact reporting</div>
        <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> FERPA-aware by design</div>
        <div className="flex items-center gap-2"><Users className="w-4 h-4" /> Family-friendly summaries</div>
      </div>
    </div>
  </section>
);

const Footer = () => (
  <footer className="border-t border-slate-200 bg-white py-10">
    <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-900 text-white">
          <Sparkles className="w-3 h-3" />
        </span>
        <span className="font-display font-semibold text-slate-900">OpenLab</span>
        <span>· powered by S.A.T.</span>
      </div>
      <div>© {new Date().getFullYear()} OpenLab Smart Academic Token LLC.</div>
    </div>
  </footer>
);

export default function Landing() {
  return (
    <div data-testid="landing-page" className="min-h-screen bg-white">
      <NavBar />
      <Hero />
      <Mission />
      <HowItWorks />
      <SATProtocol />
      <PilotCTA />
      <Footer />
    </div>
  );
}
