"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    async function checkAdmin() {
      try {
        const res = await api.get("/api/admin/users");
        void res;
        setChecked(true);
      } catch {
        router.push("/dashboard");
      }
    }
    checkAdmin();
  }, [router]);

  if (!checked) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-text-muted">Checking access...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <nav className="flex items-center gap-6 px-6 py-4 border-b border-border-subtle">
        <span className="font-display text-lg text-text-primary">Admin</span>
        <Link href="/admin/users" className="text-sm text-text-muted hover:text-text-primary transition-colors">
          Users
        </Link>
        <Link href="/admin/reminders" className="text-sm text-text-muted hover:text-text-primary transition-colors">
          Reminders
        </Link>
        <Link href="/admin/live" className="text-sm text-text-muted hover:text-text-primary transition-colors">
          Live Activity
        </Link>
        <Link href="/dashboard" className="text-sm text-text-muted hover:text-text-primary transition-colors ml-auto">
          ← Back to app
        </Link>
      </nav>
      {children}
    </div>
  );
}