"use client";

import { Heart, Dumbbell, BookOpen, Brain, Wallet, Sparkles, LucideIcon } from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Health: Heart,
  Fitness: Dumbbell,
  Learning: BookOpen,
  Mindfulness: Brain,
  Finance: Wallet,
  Custom: Sparkles,
};

const CATEGORY_COLORS: Record<string, string> = {
  Health: "#FF7A45",
  Fitness: "#7FB88A",
  Learning: "#7A9CC6",
  Mindfulness: "#C68AC6",
  Finance: "#D4B45A",
  Custom: "#8A9089",
};

export default function CategoryIcon({
  category,
  active = true,
  size = 20,
}: {
  category: string;
  active?: boolean;
  size?: number;
}) {
  const Icon = CATEGORY_ICONS[category] ?? Sparkles;
  const color = CATEGORY_COLORS[category] ?? "#8A9089";

  return (
    <div
      className="flex items-center justify-center rounded-xl transition-colors"
      style={{
        width: size + 24,
        height: size + 24,
        backgroundColor: active ? `${color}22` : "#171C19",
        border: `1px solid ${active ? `${color}44` : "#262B27"}`,
      }}
    >
      <Icon size={size} color={active ? color : "#4A4F4B"} strokeWidth={2} />
    </div>
  );
}