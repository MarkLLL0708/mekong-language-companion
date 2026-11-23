import { useMemo } from "react";
import type { Gift, GiftEffect } from "@/lib/call-gifts";

const PARTICLES: Record<GiftEffect, string[]> = {
  kisses: ["💋", "💋", "❤️", "💕", "💗"],
  petals: ["🌹", "🌸", "❤️", "🥀"],
  steam: ["☕", "✨", "🤍", "💫"],
  sparkle: ["✨", "💖", "⭐", "💫"],
  gold: ["💎", "✨", "👑", "💛", "🌟"],
};

/** Full-screen TikTok-style gift celebration; keyed by burst id so each send replays. */
export function GiftBurst({ gift, combo, label }: { gift: Gift; combo: number; label: string }) {
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const pool = PARTICLES[gift.effect];
    return { ch: pool[i % pool.length], left: Math.random() * 100, delay: Math.random() * 0.9, dur: 1.8 + Math.random() * 1.4,
      size: 1.4 + Math.random() * 2.2, drift: (Math.random() - 0.5) * 160, rot: (Math.random() - 0.5) * 120 };
  }), [gift]);
  return <div className={`gift-burst gift-burst-${gift.effect}`} aria-hidden="true">
    <div className="gift-burst-glow" />
    {bits.map((b, i) => <span key={i} className="gift-bit" style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, fontSize: `${b.size}rem`, ["--drift" as string]: `${b.drift}px`, ["--rot" as string]: `${b.rot}deg` }}>{b.ch}</span>)}
    <div className="gift-hero"><span>{gift.emoji}</span>{combo > 1 && <b className="gift-combo">x{combo}</b>}</div>
    <div className="gift-toast">{label}</div>
  </div>;
}
