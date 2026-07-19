"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Link from "next/link";

export default function ProfilePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("");
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api
      .get("/api/auth/me")
      .then((res) => {
        const u = res.data.user;
        setName(u.name);
        setTimezone(u.timezone);
        setEmailNotif(u.notificationPrefs.email);
        setPushNotif(u.notificationPrefs.push);
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.patch("/api/auth/me", {
        name,
        timezone,
        notificationPrefs: { email: emailNotif, push: pushNotif },
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-text-muted">Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-md mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text-primary text-sm mb-6 inline-block transition-colors">
        ← Back to dashboard
      </Link>
      <h1 className="font-display text-3xl text-text-primary mb-8">Profile & Settings</h1>

      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <label className="block text-sm text-text-muted mb-1.5">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg bg-bg-surface border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
          />
        </div>

        <div>
          <label className="block text-sm text-text-muted mb-1.5">Timezone</label>
          <input
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-lg bg-bg-surface border border-border-subtle px-4 py-2.5 text-text-primary outline-none focus:border-accent-ember"
            placeholder="e.g. Asia/Karachi"
          />
          <p className="text-xs text-text-muted mt-1">
            Determines when your day starts and ends for streaks and reminders.
          </p>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-lg p-4 space-y-3">
          <p className="text-sm text-text-muted mb-1">Notifications</p>
          <label className="flex items-center justify-between text-sm text-text-primary">
            Email reminders
            <input type="checkbox" checked={emailNotif} onChange={(e) => setEmailNotif(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between text-sm text-text-primary">
            Push reminders
            <input type="checkbox" checked={pushNotif} onChange={(e) => setPushNotif(e.target.checked)} />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-accent-ember text-bg-primary font-medium py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>

        {saved && <p className="text-accent-sage text-sm text-center">Saved ✓</p>}
      </form>
    </main>
  );
}