"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  habitCount: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const res = await api.get("/api/admin/users");
      setUsers(res.data.users);
    } catch {
      setError("Couldn't load users.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleSuspend(user: AdminUser) {
    const action = user.status === "active" ? "suspend" : "reactivate";
    try {
      await api.patch(`/api/admin/users/${user._id}/${action}`);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === user._id
            ? { ...u, status: user.status === "active" ? "suspended" : "active" }
            : u
        )
      );
    } catch {
      setError("Couldn't update user status.");
    }
  }

  if (loading) {
    return (
      <main className="px-6 py-10 max-w-4xl mx-auto">
        <p className="text-text-muted">Loading users...</p>
      </main>
    );
  }

  return (
    <main className="px-6 py-10 max-w-4xl mx-auto">
      <h1 className="font-display text-2xl text-text-primary mb-6">Users</h1>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="bg-bg-surface border border-border-subtle rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-text-muted text-left">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Habits</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-b border-border-subtle last:border-0">
                <td className="px-5 py-3 text-text-primary">{u.name}</td>
                <td className="px-5 py-3 text-text-muted">{u.email}</td>
                <td className="px-5 py-3 text-text-muted font-mono">{u.habitCount}</td>
                <td className="px-5 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      u.status === "active"
                        ? "bg-accent-sage/20 text-accent-sage"
                        : "bg-red-950/40 text-red-400"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {u.role !== "admin" && (
                    <button
                      onClick={() => toggleSuspend(u)}
                      className="text-xs text-accent-ember hover:opacity-80 transition-opacity"
                    >
                      {u.status === "active" ? "Suspend" : "Reactivate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}