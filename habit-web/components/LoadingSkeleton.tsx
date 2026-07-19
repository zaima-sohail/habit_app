"use client";

export function LoadingSkeleton({
  lines = 3,
  lineHeight = 12,
}: {
  lines?: number;
  lineHeight?: number;
}) {
  return (
    <div className="space-y-2 animate-pulse" aria-busy="true" aria-live="polite">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-2 rounded bg-bg-surface border border-border-subtle"
          style={{ height: lineHeight }}
        />
      ))}
    </div>
  );
}

export function CardSkeleton({
  rows = 3,
}: {
  rows?: number;
}) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-xl p-5 animate-pulse" aria-busy="true" aria-live="polite">
      <LoadingSkeleton lines={rows} lineHeight={14} />
    </div>
  );
}

