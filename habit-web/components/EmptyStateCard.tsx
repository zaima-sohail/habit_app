"use client";

export default function EmptyStateCard({
  message,
}: {
  message: string;
}) {
  return (
    <div className="text-center py-10 text-text-muted text-sm bg-bg-surface/50 border border-dashed border-border-subtle rounded-lg">
      {message}
    </div>
  );
}

