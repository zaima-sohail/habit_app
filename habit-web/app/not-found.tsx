import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-accent-ember text-sm mb-4">404</p>
      <h1 className="font-display text-4xl text-text-primary mb-3">
        This streak doesn&apos;t exist.
      </h1>
      <p className="text-text-muted mb-8 max-w-sm">
        The page you&apos;re looking for wandered off. Let&apos;s get you back on track.
      </p>
      <Link
        href="/dashboard"
        className="bg-accent-ember text-bg-primary px-6 py-2.5 rounded-lg font-medium hover:opacity-90 transition-opacity"
      >
        Back to dashboard
      </Link>
    </main>
  );
}