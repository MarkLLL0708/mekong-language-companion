import { useMemo } from "react";

/** Big emoji that sweeps across the whole screen with a shower of matching emoji; keyed per send so it replays. */
export function ReactionBurst({ emoji, swarm }: { emoji: string; swarm: string[] }) {
  const bits = useMemo(() => Array.from({ length: 42 }, (_, i) => ({
    ch: swarm[i % swarm.length], left: Math.random() * 100, delay: Math.random() * 1.1, dur: 2 + Math.random() * 1.6,
    size: 1.6 + Math.random() * 2.8, drift: (Math.random() - 0.5) * 220, rot: (Math.random() - 0.5) * 140,
  })), [swarm]);
  return <div className="reaction-burst" aria-hidden="true">
    <div className="reaction-burst-glow" />
    {bits.map((b, i) => <span key={i} className="gift-bit" style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, fontSize: `${b.size}rem`, ["--drift" as string]: `${b.drift}px`, ["--rot" as string]: `${b.rot}deg` }}>{b.ch}</span>)}
    <span className="reaction-hero">{emoji}</span>
  </div>;
}
