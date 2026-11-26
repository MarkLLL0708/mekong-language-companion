/** Only the latest turn may publish messages, timers, or state changes. */
export class DramaTurnControl {
  private controller: AbortController | null = null;
  private active = false;

  get running() { return this.active; }

  begin() {
    this.controller?.abort();
    this.controller = new AbortController();
    this.active = true;
    return this.controller.signal;
  }

  current(signal: AbortSignal) {
    return this.controller?.signal === signal && !signal.aborted;
  }

  finish(signal: AbortSignal) {
    if (this.current(signal)) this.active = false;
  }

  cancel() {
    this.controller?.abort();
    this.active = false;
  }
}

export function waitForDramaMessage(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const stop = () => { clearTimeout(timer); resolve(false); };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve(true);
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });
}

export function dramaInterruptionRule(interrupted: boolean, speaker: string) {
  if (!interrupted) return "";
  return `\nUSER INTERRUPTION: The user cut in while ${speaker || "a character"} was preparing a reply. Discard the unsent exchange. The FIRST reply must address the user's newest actual words, not the old argument. The interrupted character reacts first unless the user explicitly addressed someone else. Use a brief startled or defensive reaction, then a concrete answer or challenge tied to the existing scenario and receipts. Other characters may pick apart a contradiction or switch sides. Never invent what the user said or assume guilt just because they interrupted. Keep reactions punchy, emotionally varied, and stop for the user's next move.`;
}

export function dramaSecondsLeft(startedAt: number, now: number, seconds: number) {
  return Math.min(seconds, Math.max(0, seconds - (now - startedAt) / 1000));
}