import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Pause, Play, Volume2 } from "lucide-react";
import { voiceTts } from "@/lib/voice.functions";
import { estimateSeconds } from "@/lib/voice-notes";
import { useLang } from "./Language";

const BARS = [5, 9, 14, 8, 17, 11, 6, 13, 18, 10, 7, 15, 12, 6, 16, 9, 13, 7, 11, 5, 14, 8];
let current: HTMLAudioElement | null = null; // only one clip plays at a time

function lateNight() { const h = new Date().getHours(); return h >= 22 || h < 5; }
function fmt(sec: number) { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }

function useClip(companionId: string, text: string) {
  const synth = useServerFn(voiceTts);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(estimateSeconds(text));

  useEffect(() => () => { audioRef.current?.pause(); if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const toggle = async () => {
    const existing = audioRef.current;
    if (existing) {
      if (existing.paused) { if (current && current !== existing) current.pause(); current = existing; await existing.play().catch(() => {}); }
      else existing.pause();
      return;
    }
    setState("loading");
    try {
      const payload = await synth({ data: { text, companion_id: companionId, late_night: lateNight() } });
      const bin = atob(payload.audio_base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: payload.content_type }));
      urlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onloadedmetadata = () => { if (Number.isFinite(audio.duration)) setDuration(audio.duration); };
      audio.ontimeupdate = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
      audio.onplay = () => setState("playing");
      audio.onpause = () => setState("paused");
      audio.onended = () => { setState("paused"); setProgress(0); };
      if (current) current.pause();
      current = audio;
      await audio.play();
    } catch {
      // Fallback: the browser's own Vietnamese speech.
      if (typeof window === "undefined" || !("speechSynthesis" in window)) { setState("idle"); throw new Error("voice_failed"); }
      if (current) current.pause();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "vi-VN";
      const vi = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("vi"));
      if (vi) u.voice = vi;
      const started = Date.now(); const est = estimateSeconds(text);
      const tick = window.setInterval(() => setProgress(Math.min(1, (Date.now() - started) / 1000 / est)), 200);
      u.onstart = () => setState("playing");
      u.onend = u.onerror = () => { window.clearInterval(tick); setState("idle"); setProgress(0); };
      window.speechSynthesis.speak(u);
    }
  };
  return { state, progress, duration, toggle };
}

/** A companion voice note bubble: play/pause, waveform and duration. */
export function AudioMessage({ companionId, text }: { companionId: string; text: string }) {
  const { t } = useLang();
  const { state, progress, duration, toggle } = useClip(companionId, text);
  const [showText, setShowText] = useState(false);
  const [failed, setFailed] = useState(false);
  const playing = state === "playing";
  return <div className="voice-note">
    <div className={`voice-note-row${playing ? " is-playing" : ""}`}>
      <button type="button" className="voice-note-play" aria-label={playing ? t("Tạm dừng", "Pause") : t("Nghe tin nhắn thoại", "Play voice note")}
        onClick={() => { setFailed(false); toggle().catch(() => setFailed(true)); }}>
        {state === "loading" ? <LoaderCircle size={18} className="animate-spin" /> : playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <div className="voice-note-wave" aria-hidden>
        {BARS.map((h, i) => <i key={i} style={{ height: h, opacity: i / BARS.length <= progress ? 1 : 0.38 }} />)}
      </div>
      <span className="voice-note-time">{fmt(playing || progress ? duration * (1 - progress) : duration)}</span>
    </div>
    {failed && <small className="voice-note-error">{t("Chưa phát được, thử lại nhé.", "Couldn't play it, try again.")}</small>}
    <button type="button" className="voice-note-toggle" onClick={() => setShowText((v) => !v)}>{showText ? t("Ẩn chữ", "Hide text") : t("Xem chữ", "Show text")}</button>
    {showText && <p className="voice-note-text">{text}</p>}
  </div>;
}

/** Small "listen" button under any regular companion text reply. */
export function ListenButton({ companionId, text }: { companionId: string; text: string }) {
  const { t } = useLang();
  const { state, toggle } = useClip(companionId, text);
  return <button type="button" className={`msg-listen${state === "playing" ? " on" : ""}`} aria-label={t("Nghe giọng", "Listen")}
    onClick={() => { toggle().catch(() => {}); }}>
    {state === "loading" ? <LoaderCircle size={13} className="animate-spin" /> : state === "playing" ? <Pause size={13} /> : <Volume2 size={13} />}
    <span>{state === "playing" ? t("Đang nói", "Speaking") : t("Nghe", "Listen")}</span>
  </button>;
}
