import { useEffect, useState } from "react";

/** Slim progress bar while the character's reply is on its way. Eases toward ~92%, then completes. */
export function ReplyProgress({ active, expectedMs, label }: { active: boolean; expectedMs: number; label: string }) {
  const [phase, setPhase] = useState<"idle" | "run" | "done">("idle");
  useEffect(() => {
    if (active) {
      setPhase("idle");
      const start = window.setTimeout(() => setPhase("run"), 30);
      return () => window.clearTimeout(start);
    }
    setPhase((p) => (p === "run" ? "done" : p));
    const hide = window.setTimeout(() => setPhase("idle"), 420);
    return () => window.clearTimeout(hide);
  }, [active]);

  if (!active && phase === "idle") return null;
  const scale = phase === "run" ? 0.92 : phase === "done" ? 1 : 0.04;
  return <div className={`reply-progress${phase === "done" ? " is-done" : ""}`} role="progressbar" aria-label={label} aria-busy={active}>
    <i style={{ transform: `scaleX(${scale})`, transitionDuration: phase === "run" ? `${expectedMs}ms` : "260ms" }} />
  </div>;
}
