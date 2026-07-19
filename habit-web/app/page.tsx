"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";

const HeroScene = dynamic(() => import("@/components/HeroScene"), { ssr: false });

const FEATURES = [
  {
    title: "Streaks that stick",
    body: "Timezone-correct streak tracking that never breaks unfairly, even at midnight or across DST.",
    icon: "🔥",
  },
  {
    title: "See your progress",
    body: "GitHub-style heatmaps and completion charts turn weeks of effort into something you can actually see.",
    icon: "📊",
  },
  {
    title: "Reminders that work",
    body: "Per-habit reminders fire in your own local time, never someone else's server clock.",
    icon: "⏰",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-hidden">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <span className="font-display text-xl text-text-primary">Ember</span>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm text-text-muted hover:text-text-primary transition-colors">
            Log in
          </Link>
          <Link
            href="/register"
            className="text-sm bg-accent-ember text-bg-primary px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-6xl mx-auto px-6 pt-8 pb-20 grid md:grid-cols-2 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1 className="font-display text-5xl md:text-6xl leading-[1.05] text-text-primary mb-6">
            Build habits that <span className="text-accent-ember">actually</span> last.
          </h1>
          <p className="text-text-muted text-lg mb-8 max-w-md">
            Track daily habits and long-term goals with streaks that respect your timezone,
            reminders that arrive on time, and progress you can watch grow.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/register"
              className="bg-accent-ember text-bg-primary px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Start your streak
            </Link>
            <Link
              href="/login"
              className="text-text-muted hover:text-text-primary transition-colors text-sm"
            >
              I already have an account →
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
          className="h-[380px] md:h-[440px]"
        >
          <HeroScene />
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-bg-surface border border-border-subtle rounded-xl p-6"
            >
              <span className="text-3xl mb-3 block">{f.icon}</span>
              <h3 className="font-display text-xl text-text-primary mb-2">{f.title}</h3>
              <p className="text-text-muted text-sm leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-6xl mx-auto px-6 pb-24 text-center">
        <h2 className="font-display text-3xl text-text-primary mb-4">
          Your streak starts today.
        </h2>
        <Link
          href="/register"
          className="inline-block bg-accent-ember text-bg-primary px-8 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
        >
          Create your account
        </Link>
      </section>
    </main>
  );
}