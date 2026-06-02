/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ArrowRight, Star, ShieldAlert, BadgeInfo, CheckCircle, Zap, AudioLines, Flame, Users, BookOpen, Layers, PhoneCall, HelpCircle, FileText } from "lucide-react";
import InteractiveSample from "./InteractiveSample";
import { TaskType, BASE_RATES_INR } from "../types";

interface LandingPageProps {
  onNavigate: (page: string) => void;
  stats: {
    activeAnnotators: number;
    tasksCompleted: number;
    avgAccuracy: number;
  };
}

export default function LandingPage({ onNavigate, stats }: LandingPageProps) {
  const [pricingFilter, setPricingFilter] = useState<"standard" | "verified">("standard");

  const problemCards = [
    {
      title: "Existing platforms ignore AI startups",
      desc: "Legacy tools want ₹50 Lakh enterprise contracts just to talk to your team. We serve the early-stage solo builders with zero setup minimums."
    },
    {
      title: "No demographic data — just anonymous clicks",
      desc: "Get insights routed to real Indian demographics. Filter panel by specific age guilds, languages, and technical student/professional tiers."
    },
    {
      title: "No quality filter — random low-tier work",
      desc: "We screen every single answer with active honeypots. Bot-clickers or lazy copy-pasters are flagged, discarded, and replaced for free instantly."
    }
  ];

  const taskTypesList = [
    {
      type: TaskType.AI_QUALITY,
      icon: <Star className="text-amber-500" size={18} />,
      desc: "Compare pair outputs (A vs B) side-by-side with weighted, high-consensus preference tags.",
      badge: ""
    },
    {
      type: TaskType.VOICE_RECORDING,
      icon: <AudioLines className="text-brand-teal" size={18} />,
      desc: "Collect authentic audio clips spoken in real regional accents across major native Indian scripts.",
      badge: "INDIA EXCLUSIVE — Hindi, Tamil, Telugu + 9 more"
    },
    {
      type: TaskType.RESPONSE_CORRECTION,
      icon: <Zap className="text-amber-400" size={18} />,
      desc: "In-depth prompt rewriting. Scored annotators completely fix AI errors, structural lies, and bugs.",
      badge: ""
    },
    {
      type: TaskType.RESPONSE_RANKING,
      icon: <Layers className="text-brand-purple" size={18} />,
      desc: "Rank lists of up to 5 diverse candidate model generated outputs to fine-tune RLHF preferences.",
      badge: ""
    },
    {
      type: TaskType.DATA_LABELING,
      icon: <BookOpen className="text-blue-500" size={18} />,
      desc: "Categorize text paragraphs, extract details, or outline tags for raw content libraries.",
      badge: ""
    },
    {
      type: TaskType.TRANSCRIPTION_CHECK,
      icon: <HelpCircle className="text-pink-400" size={18} />,
      desc: "Listen to raw voice audio recordings and proofread or score model-transcribed texts for accuracy.",
      badge: ""
    },
    {
      type: TaskType.VOICE_RATING,
      icon: <Users className="text-brand-teal" size={18} />,
      desc: "Rate synthesized TTS sample vocal accents for natural flow, speed metrics, and audio alignment.",
      badge: ""
    },
    {
      type: TaskType.AD_JUDGE,
      icon: <FileText className="text-green-500" size={18} />,
      desc: "Measure ad banner texts and graphics against target brand-safety criteria.",
      badge: ""
    },
    {
      type: TaskType.UX_SENSE,
      icon: <Flame className="text-orange-500" size={18} />,
      desc: "Upload app screenshots or wireframe panels to verify localized text readability and aesthetic flow.",
      badge: ""
    },
    {
      type: TaskType.PREFERENCE,
      icon: <CheckCircle className="text-indigo-400" size={18} />,
      desc: "Simplest binary validation layout. Select which simple text block best answers standard user briefs.",
      badge: ""
    }
  ];

  return (
    <div className="min-h-screen bg-brand-bg-primary text-brand-text-primary selection:bg-brand-amber selection:text-brand-bg-primary">
      {/* SECTION 1 — HERO HEADER */}
      <header className="border-b border-brand-border bg-brand-bg-surface/90 sticky top-0 z-50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-display font-bold tracking-tight text-brand-text-primary flex items-center gap-1.5">
              <span className="w-5 h-5 bg-brand-amber rounded-sm flex items-center justify-center text-brand-bg-primary text-xs font-mono font-black">
                S
              </span>
              SIGNAL
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-mono">
            <a href="#problem" className="text-brand-text-muted hover:text-brand-text-primary transition-all">
              For Teams
            </a>
            <a href="#task-types" className="text-brand-text-muted hover:text-brand-text-primary transition-all">
              Task Types
            </a>
            <a href="#pricing" className="text-brand-text-muted hover:text-brand-text-primary transition-all">
              Pricing
            </a>
            <a href="#guarantee" className="text-brand-text-muted hover:text-brand-text-primary transition-all">
              Quality Assurance
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate("login")}
              className="text-xs font-mono text-brand-text-muted hover:text-brand-text-primary px-3 py-1.5 transition-all cursor-pointer"
            >
              Sign In
            </button>
            <button
              id="btn-get-started"
              onClick={() => onNavigate("signup")}
              className="bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-mono text-xs font-semibold px-4 py-2 rounded flex items-center gap-1 transition-all cursor-pointer"
            >
              Get Started <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </header>

      {/* HERO HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 md:py-28 border-b border-brand-border bg-radial from-brand-bg-surface to-brand-bg-primary">
        <div className="max-w-4xl mx-auto text-center px-4">
          <div className="inline-flex items-center gap-2 bg-brand-bg-elevated border border-brand-border px-3 py-1 rounded-full text-xs font-mono mb-6 text-brand-text-muted">
            <span className="w-2 h-2 rounded-full bg-brand-amber animate-pulse"></span>
            <span>Self-Serve AI Data Annotation for India</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight leading-[1.1] mb-6">
            Train your AI on <br />
            <span className="text-brand-amber">verified human intelligence.</span>
          </h1>

          <p className="text-base sm:text-lg text-brand-text-muted max-w-2xl mx-auto mb-8 font-sans leading-relaxed">
            Access a scored, honeypot-filtered human panel — Indian AI startups, served fast. Define task specs online, fund your batch, and download weighted demographic data.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-4">
            <button
              id="hero-create-btn"
              onClick={() => onNavigate("signup")}
              className="w-full sm:w-auto bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-mono text-sm font-semibold px-6 py-3 rounded flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-brand-amber/10"
            >
              Create your first task <ArrowRight size={15} />
            </button>
          </div>

          <p className="text-xs font-mono text-brand-text-muted tracking-wide mt-3">
            No enterprise contract · No Scale AI pricing · Pay per response
          </p>
        </div>
      </section>

      {/* SECTION 2 — LIVE STATS BAR */}
      <section className="bg-brand-bg-elevated/70 border-b border-brand-border py-4 font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center md:divide-x md:divide-brand-border">
            <div className="p-2">
              <span className="text-xs text-brand-text-muted block uppercase tracking-wider">Active Annotators</span>
              <span className="text-xl sm:text-2xl font-bold text-brand-amber mt-1 block">
                {stats.activeAnnotators.toLocaleString()}
              </span>
            </div>
            <div className="p-2">
              <span className="text-xs text-brand-text-muted block uppercase tracking-wider">Tasks Completed</span>
              <span className="text-xl sm:text-2xl font-bold text-brand-text-primary mt-1 block">
                {stats.tasksCompleted.toLocaleString()}+
              </span>
            </div>
            <div className="p-2">
              <span className="text-xs text-brand-text-muted block uppercase tracking-wider">Avg. Accuracy Score</span>
              <span className="text-xl sm:text-2xl font-bold text-brand-green mt-1 block">
                {stats.avgAccuracy}%
              </span>
            </div>
            <div className="p-2">
              <span className="text-xs text-brand-text-muted block uppercase tracking-wider">Languages Supported</span>
              <span className="text-xl sm:text-2xl font-bold text-brand-teal mt-1 block">
                13 Regional
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — THE PROBLEM */}
      <section id="problem" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-brand-border">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs uppercase font-mono tracking-widest text-brand-amber mb-2">THE REALITY</h2>
          <h3 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-brand-text-primary">
            Scale AI wants ₹50L contracts. <br className="hidden sm:inline" /> You need 500 responses.
          </h3>
          <p className="text-xs font-mono text-brand-text-muted mt-2">
            Why building modern models on traditional micro-task platforms is fundamentally broken.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {problemCards.map((p, i) => (
            <div key={i} className="bg-brand-bg-surface border border-brand-border p-6 rounded-lg relative overflow-hidden group hover:border-brand-amber/40 transition-all">
              <div className="absolute top-0 left-0 w-1 h-full bg-brand-amber/15 group-hover:bg-brand-amber transition-all"></div>
              <span className="text-xs font-mono text-brand-amber mb-3 block">0{i + 1} //</span>
              <h4 className="text-base font-display font-medium text-brand-text-primary mb-3">
                {p.title}
              </h4>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4 — LIVE RESULTS SAMPLE */}
      <section className="py-20 bg-brand-bg-elevated/20 border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs uppercase font-mono tracking-widest text-[#06b6d4] mb-2">LIVE REPORT PREVIEW</h2>
            <h3 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-brand-text-primary animate-pulse">
              This is what an active SIGNAL report looks like.
            </h3>
            <p className="text-xs text-brand-text-muted font-mono mt-1">
              Weighting model preference by annotator historical metrics. No spreadsheet messy formatting.
            </p>
          </div>

          <InteractiveSample />
        </div>
      </section>

      {/* SECTION 5 — TASK TYPES */}
      <section id="task-types" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-brand-border">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs uppercase font-mono tracking-widest text-brand-purple mb-2">FUNCTIONAL CAPABILITY</h2>
          <h3 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-brand-text-primary">
            What can you run on SIGNAL?
          </h3>
          <p className="text-xs text-brand-text-muted font-mono mt-2">
            10 engineered task types optimized with custom submission cards mapped directly to mobile responsive annotators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {taskTypesList.map((t, idx) => (
            <div key={idx} className="bg-brand-bg-surface border border-brand-border p-5 rounded-lg flex flex-col justify-between hover:border-brand-border/90 transition-all">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="bg-brand-bg-elevated p-2 rounded border border-brand-border">
                    {t.icon}
                  </div>
                  <span className="text-xs font-mono font-bold text-brand-amber">
                    ₹{BASE_RATES_INR[t.type]}/resp
                  </span>
                </div>
                <h4 className="text-sm font-mono font-medium text-brand-text-primary mb-2 flex items-center gap-1.5">
                  {t.type}
                </h4>
                <p className="text-xs text-brand-text-muted leading-relaxed">
                  {t.desc}
                </p>
              </div>
              {t.badge && (
                <div className="mt-4 pt-3 border-t border-brand-border/40">
                  <span className="text-[10px] font-mono bg-brand-teal/10 text-brand-teal border border-brand-teal/20 px-1.5 py-0.5 rounded uppercase font-semibold">
                    {t.badge}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 6 — PRICING */}
      <section id="pricing" className="py-20 bg-brand-bg-surface/30 border-b border-brand-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xs uppercase font-mono tracking-widest text-brand-amber mb-2">PRICING ACCENTS</h2>
            <h3 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-brand-text-primary">
              Transparent pricing. No hidden fees.
            </h3>
            <p className="text-xs text-brand-text-muted font-mono mt-1">
              Select verified tiers to unlock advanced filter targeting specs.
            </p>

            <div className="inline-flex items-center gap-1 mt-6 bg-brand-bg-elevated p-1 rounded border border-brand-border font-mono text-xs">
              <button
                onClick={() => setPricingFilter("standard")}
                className={`py-1 px-3 rounded transition-all cursor-pointer ${
                  pricingFilter === "standard" ? "bg-brand-amber text-brand-bg-primary font-bold" : "text-brand-text-muted"
                }`}
              >
                Standard Any-Rank
              </button>
              <button
                onClick={() => setPricingFilter("verified")}
                className={`py-1 px-3 rounded transition-all cursor-pointer ${
                  pricingFilter === "verified" ? "bg-brand-amber text-brand-bg-primary font-bold" : "text-brand-text-muted"
                }`}
              >
                Verified Analyst+ Tiers (+₹6)
              </button>
            </div>
          </div>

          <div className="border border-brand-border rounded-lg overflow-hidden font-mono text-xs">
            <div className="grid grid-cols-3 bg-brand-bg-elevated p-3 border-b border-brand-border font-bold text-brand-text-muted uppercase">
              <span>Task Type</span>
              <span className="text-center">Rate / Resp</span>
              <span className="text-right">Honeypot Audit</span>
            </div>
            {Object.entries(BASE_RATES_INR).map(([type, rate], i) => (
              <div key={i} className="grid grid-cols-3 p-3 border-b border-brand-border hover:bg-brand-bg-elevated/30 transition-all">
                <span className="text-brand-text-primary font-medium">{type}</span>
                <span className="text-center font-bold text-brand-amber">
                  ₹{pricingFilter === "verified" ? rate + 6 : rate}
                </span>
                <span className="text-right text-brand-green">INCLUDED gratis</span>
              </div>
            ))}
          </div>

          <div className="mt-4 text-center">
            <span className="text-xs text-brand-text-muted italic">
              * Note: Voice Tasks include access to native speech recordings within 13 official regional dialects.
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 7 — HOW IT WORKS */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-brand-border">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs uppercase font-mono tracking-widest text-brand-teal mb-2">THE PIPELINE</h2>
          <h3 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-brand-text-primary">
            How it works
          </h3>
          <p className="text-xs text-brand-text-muted font-mono mt-2">
            Go from structured prompt draft to verified data analysis packet in 3 streamlined steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-full bg-brand-amber/10 border border-brand-amber/30 text-brand-amber flex items-center justify-center font-mono font-bold mx-auto text-sm">
              1
            </div>
            <h4 className="text-base font-display font-medium text-brand-text-primary">
              Create your task
            </h4>
            <p className="text-xs text-brand-text-muted max-w-xs mx-auto leading-relaxed">
              Define prompts, enter custom responses, write labels, or upload voice sentences through our 3-step client wizard.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-full bg-brand-teal/10 border border-brand-teal/30 text-brand-teal flex items-center justify-center font-mono font-bold mx-auto text-sm">
              2
            </div>
            <h4 className="text-base font-display font-medium text-brand-text-primary">
              We route & verify
            </h4>
            <p className="text-xs text-brand-text-muted max-w-xs mx-auto leading-relaxed">
              Our automated targeting system loads tasks onto verified annotators' mobile apps. Active honeypot questions run parallel to capture bots.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-full bg-brand-purple/10 border border-brand-purple/30 text-brand-purple flex items-center justify-center font-mono font-bold mx-auto text-sm">
              3
            </div>
            <h4 className="text-base font-display font-medium text-brand-text-primary">
              Download clean results
            </h4>
            <p className="text-xs text-brand-text-muted max-w-xs mx-auto leading-relaxed">
              Receive complete summaries, comprehensive demographic donuts, age metrics, and CSV format raw responses matching LLM standards.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 8 — TRUST SIGNALS */}
      <section id="guarantee" className="py-20 bg-brand-bg-elevated/40 border-b border-brand-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xs uppercase font-mono tracking-widest text-brand-amber mb-2">QUALITY DECREMENT SAFEGUARD</h2>
            <h3 className="text-2xl font-display font-semibold text-brand-text-primary">
              No compromises. Pure human consensus.
            </h3>
          </div>

          <div className="space-y-4">
            <div className="bg-brand-bg-surface border border-brand-border p-4 rounded flex items-start gap-4">
              <span className="text-brand-amber font-mono text-sm mt-0.5">✓</span>
              <div>
                <h5 className="text-sm font-mono font-medium text-brand-text-primary">First-Time Client Screening</h5>
                <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
                  First-time client budgets are carefully validated by the Signal founder manually before deployment. Once marked verified, future tasks launch instantly to the network upon transaction reference.
                </p>
              </div>
            </div>

            <div className="bg-brand-bg-surface border border-brand-border p-4 rounded flex items-start gap-4">
              <span className="text-brand-green font-mono text-sm mt-0.5">●</span>
              <div>
                <h5 className="text-sm font-mono font-medium text-brand-text-primary">Algorithmic Honeypots</h5>
                <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
                  We interleave calibration challenges into the annotator feedback cycles. Fast clickers who fail calibration checkpoints are automatically disqualified, and their logs are instantly discarded without charging your account balance.
                </p>
              </div>
            </div>

            <div className="bg-brand-bg-surface border border-brand-border p-4 rounded flex items-start gap-4">
              <span className="text-brand-teal font-mono text-sm mt-0.5">✓</span>
              <div>
                <h5 className="text-sm font-mono font-medium text-brand-text-primary">30-Day Guaranteed Payouts</h5>
                <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
                  Every response is rewarded directly to the annotators' wallets within 30 days of submission, ensuring the Indian developer panel remains highly motivated, reliable, and active.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9 — FOOTER */}
      <footer className="bg-brand-bg-primary text-brand-text-muted py-12 px-4 border-t border-brand-border font-mono text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-base text-brand-text-primary font-display font-extrabold tracking-tight">SIGNAL</span>
            <p className="text-[11px] text-brand-text-muted">Train your AI models on verified high-consensus regional intelligence.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 text-center">
            <span>© 2026 SIGNAL Inc. Noida / Bengaluru</span>
            <span className="text-brand-border">|</span>
            <span>Founder contact: royrathoad@gmail.com</span>
            <span className="text-brand-border">|</span>
            <a onClick={() => onNavigate("login")} className="text-brand-amber hover:underline cursor-pointer">
              Leaderboard
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
