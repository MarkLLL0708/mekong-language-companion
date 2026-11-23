import { useCallback, useEffect, useRef, useState } from "react";
import { Captions, CaptionsOff, Gift as GiftIcon, Hand, Keyboard, LoaderCircle, MessageSquareText, Mic, MicOff, PhoneOff, Send, Square, Video, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LangToggle, useLang } from "./Language";
import { describeCallFrame } from "@/lib/call-vision.functions";
import { endVideoCall, recordVideoCallMinute, startVideoCall } from "@/lib/video-call.functions";
import { signalingFrameMetadata } from "@/lib/signaling-diagnostics";
import { CallConversationPacer } from '@/lib/call-conversation';
import { giftCueText, QUICK_TOPICS, type Gift } from '@/lib/call-gifts';
import { GiftTray } from './GiftTray';
import { GiftBurst } from './GiftBurst';
import { GESTURES, OUTFITS, SCENES, BargeIn, GestureScheduler, gestureCue, lookCue, type Look } from '@/lib/call-stage';

const ALIRTC_SRC = "https://g.alicdn.com/apsara-media-box/imp-web-rtc/7.1.9/aliyun-rtc-sdk.js";

type CallText = readonly [vi: string, en: string];

type Phase = "explain" | "connecting" | "connected" | "failed" | "ended";

declare global {
  interface Window { AliRtcEngine?: any }
}

let sdkPromise: Promise<void> | null = null;
function loadAliRtcSdk(): Promise<void> {
  if (window.AliRtcEngine) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = ALIRTC_SRC;
      script.async = true;
      script.onload = () => (window.AliRtcEngine ? resolve() : reject(new Error("sdk_missing")));
      script.onerror = () => { sdkPromise = null; reject(new Error("sdk_load_failed")); };
      document.head.appendChild(script);
    });
  }
  return sdkPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number, code: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(code)), ms);
    promise.then((value) => { window.clearTimeout(timer); resolve(value); }, (error) => { window.clearTimeout(timer); reject(error); });
  });
}

export function VideoCall({ companionId, companionName, personaGender = "female", onClose, onUpgradeNeeded }: {
  companionId: string;
  companionName: string;
  personaGender?: string;
  onClose: () => void;
  onUpgradeNeeded: () => void;
}) {
  const { t } = useLang();
  const [phase, setPhase] = useState<Phase>("explain");
  const [statusText, setStatusText] = useState<CallText | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraAllowed, setCameraAllowed] = useState(true);
  const [cameraNotice, setCameraNotice] = useState(false);
  const [micAllowed, setMicAllowed] = useState(true);
  const [draft, setDraft] = useState("");
  const [caption, setCaption] = useState("");
  const [captionsOn, setCaptionsOn] = useState(true);
  const [stageOpen, setStageOpen] = useState(false);
  const [stageTab, setStageTab] = useState<"gesture" | "outfit" | "scene">("gesture");
  const [stageNote, setStageNote] = useState("");
  const gestureSchedRef = useRef(new GestureScheduler());
  const captionTimerRef = useRef<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [trayOpen, setTrayOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [burst, setBurst] = useState<{ id: number; gift: Gift; combo: number } | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  // Temporary connection diagnostics: each step is shown on the connecting screen and logged.
  const [steps, setSteps] = useState<{ label: CallText; ok: boolean }[]>([]);
  const lastStepRef = useRef<CallText>(["bắt đầu", "start"]);
  const watchdogRef = useRef<number | null>(null);
  const step = useCallback((label: CallText, ok = true) => {
    console.log(`[call] ${ok ? "ok" : "FAIL"}: ${label[1]}`);
    if (ok) lastStepRef.current = label;
    setSteps((prev) => [...prev, { label, ok }]);
  }, []);
  const clearWatchdog = useCallback(() => {
    if (watchdogRef.current) { window.clearTimeout(watchdogRef.current); watchdogRef.current = null; }
  }, []);
  const connIdRef = useRef("");
  const seqRef = useRef(100);
  const pacerRef = useRef<CallConversationPacer | null>(null);
  const pacingTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const speakingRef = useRef(false);
  const bargeInRef = useRef(new BargeIn());
  const interruptRef = useRef<() => void>(() => {});
  const micMonitorRef = useRef<{ stream: MediaStream; context: AudioContext; timer: number } | null>(null);

  const monitorMic = useCallback(async () => {
    if (micMonitorRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (endingRef.current) { stream.getTracks().forEach(track => track.stop()); return; }
      const context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser(); analyser.fftSize = 512;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const timer = window.setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        if (rms > 0.035) pacerRef.current?.userActivity(Date.now());
        // Hands-free interrupt: talking over the avatar cuts it off, like a real call.
        if (bargeInRef.current.sample(rms, speakingRef.current, Date.now())) interruptRef.current();
      }, 250);
      micMonitorRef.current = { stream, context, timer };
    } catch { /* Transcription/typing still reset activity when microphone is unavailable. */ }
  }, []);


  const engineRef = useRef<any>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const liveIdRef = useRef("");
  const transcriptRef = useRef<string[]>([]);
  const startedAtRef = useRef(0);
  const retryRef = useRef<number | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const clockRef = useRef<number | null>(null);
  const endingRef = useRef(false);
  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const teardown = useCallback(() => {
    endingRef.current = true;
    if (pacingTimerRef.current) window.clearInterval(pacingTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    pacerRef.current = null;
    const monitor = micMonitorRef.current;
    if (monitor) { window.clearInterval(monitor.timer); monitor.stream.getTracks().forEach(track => track.stop()); void monitor.context.close(); micMonitorRef.current = null; }
    if (watchdogRef.current) { window.clearTimeout(watchdogRef.current); watchdogRef.current = null; }
    if (retryRef.current) { window.clearTimeout(retryRef.current); retryRef.current = null; }
    if (heartbeatRef.current) { window.clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    if (clockRef.current) { window.clearInterval(clockRef.current); clockRef.current = null; }
    try { wsRef.current?.close(); } catch { /* already closed */ }
    wsRef.current = null;
    const engine = engineRef.current;
    engineRef.current = null;
    if (engine) {
      try { engine.leaveChannel(); } catch { /* not joined */ }
      try { engine.destroy(); } catch { /* already destroyed */ }
    }
  }, []);

  const finish = useCallback(async (reason: "user" | "credits" | "remote" | "failed") => {
    if (endingRef.current) return;
    endingRef.current = true;
    try { wsRef.current?.send(JSON.stringify({ type: 5, payload: { hangup: { live_id: liveIdRef.current } } })); } catch { /* socket gone */ }
    const elapsed = startedAtRef.current ? Math.round((Date.now() - startedAtRef.current) / 1000) : 0;
    teardown();
    if (reason === "credits") {
      setPhase("ended");
      onUpgradeNeeded();
    } else if (reason === "failed") {
      setPhase("failed");
    } else {
      setPhase("ended");
    }
    if (liveIdRef.current && elapsed > 5) {
      try {
        await endVideoCall({
          data: {
            live_id: liveIdRef.current,
            companion_id: companionId,
            transcript: transcriptRef.current.join("\n"),
            seconds: elapsed,
          },
        });
      } catch { /* summary is best-effort */ }
    }
  }, [companionId, onUpgradeNeeded, teardown]);

  const connect = useCallback(async () => {
    setPhase("connecting");
    setSteps([]);
    endingRef.current = false;
    // Watchdog: never sit on "Connecting…" forever; report the last step reached.
    clearWatchdog();
    watchdogRef.current = window.setTimeout(() => {
      if (endingRef.current) return;
      step(["Hết thời gian chờ bước tiếp theo", "Timed out waiting for the next step"], false);
      setStatusText([`Kết nối quá lâu (dừng sau: ${lastStepRef.current[0]}).`, `Connection took too long (stuck after: ${lastStepRef.current[1]}).`]);
      setPhase("failed");
      teardown();
    }, 60000);
    // Local HTTP preview does not handle application WebSocket upgrades.
    // Fail before creating a billed session instead of displaying misleading 1006.
    try {
      const capability = await withTimeout(fetch('/api/public/vidu-ws', { cache: 'no-store' }), 5000, 'relay_probe_timeout');
      const body = await capability.json() as { supported?: boolean };
      if (body.supported === false) {
        clearWatchdog();
        step(["Môi trường xem trước không hỗ trợ kết nối tín hiệu", "Preview environment does not support signaling upgrades"], false);
        setStatusText(["Hãy mở trang đã xuất bản để gọi video; bản xem trước này không hỗ trợ kết nối gọi trực tiếp.", "Open the published site to call; this preview does not support live signaling connections."]);
        setPhase('failed');
        return;
      }
    } catch { /* Older deployments may not expose capability; handshake still diagnoses. */ }
    setStatusText(["Đang xin quyền camera và micro…", "Asking for camera and microphone…"]);

    // 1. Permissions are optional: camera and mic are each handled independently.
    // A declined or missing mic switches the call to typed input, never a failure.
    const probe = async (constraints: MediaStreamConstraints) => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return false;
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        stream.getTracks().forEach((track) => track.stop());
        return true;
      } catch { return false; }
    };
    let withCamera = false;
    let withMic = false;
    if (await probe({ video: true, audio: true })) { withCamera = true; withMic = true; }
    else {
      withCamera = await probe({ video: true });
      withMic = await probe({ audio: true });
    }
    if (!withCamera) setCameraNotice(true);
    setCameraAllowed(withCamera);
    setCameraOn(withCamera);
    setMicAllowed(withMic);
    setMuted(false);

    // 2. Create the Vidu session server-side (key never leaves the server).
    setStatusText(["Đang kết nối…", "Connecting…"]);
    let session;
    try {
      step(["Đang yêu cầu phiên gọi", "Requesting session"]);
      session = await withTimeout(startVideoCall({ data: { companion_id: companionId } }), 30000, "session_timeout");
      if (endingRef.current) return;
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      clearWatchdog();
      step([`Yêu cầu phiên gọi thất bại: ${raw.slice(0, 80)}`, `Session request failed: ${raw.slice(0, 80)}`], false);
      if (raw.includes("limit_reached")) { onUpgradeNeeded(); setPhase("ended"); return; }
      if (raw.includes("no_avatar") || raw.includes("disabled") || raw.includes("not_found")) {
        setStatusText(["Nhân vật này chưa hỗ trợ gọi video.", "This character doesn't support video calls yet."]);
      } else {
        setStatusText(["Chưa kết nối được, thử lại sau nha.", "Could not connect, please try again."]);
      }
      setPhase("failed");
      return;
    }
    liveIdRef.current = session.liveId;
    step(["Đã tạo phiên, nhận vé và thông tin kết nối RTC", "Session created, ticket + RTC join info received"]);

    // 3. Control WebSocket through our proxy (ticket auth, never the API key).
    const connId = crypto.randomUUID();
    connIdRef.current = connId;
    const wsUrl = `${window.location.origin.replace(/^http/, "ws")}/api/public/vidu-ws?ticket=${encodeURIComponent(session.ticket)}&conn_id=${connId}`;
    const ws = new WebSocket(wsUrl);
    const signalStarted = Date.now();
    const traceSignal = (event: string, details: Record<string, unknown> = {}) =>
      console.log('[call] signaling', { event, elapsedMs: Date.now() - signalStarted, ...details });
    traceSignal('handshake_started');
    wsRef.current = ws;
    let wsReady = false;
    let mediaReady = false;
    let resolveReady: (() => void) | undefined;
    let rejectReady: ((error: Error) => void) | undefined;
    const signalingReady = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
    // Observe immediately so an early close cannot create an unhandled rejection while SDK loads.
    void signalingReady.catch(() => {});

    const sendConnInit = () => {
      if (!mediaReady || endingRef.current || ws.readyState !== WebSocket.OPEN) return;
      try {
        ws.send(JSON.stringify({ type: 1, live_id: session.liveId, conn_id: connId, seq_id: ++seqRef.current, payload: { conn_init: { version: 1 } } }));
        traceSignal('conn_init_sent', { type: 1 });
      } catch { /* socket not open yet */ }
    };

    ws.addEventListener("open", () => { step(["Đã mở kết nối tín hiệu (vé hợp lệ)", "Signaling relay opened (ticket accepted)"]); sendConnInit(); });
    ws.addEventListener("message", (event) => {
      traceSignal('frame_received', signalingFrameMetadata(event.data));
      let payload: any = null;
      try { payload = JSON.parse(String(event.data)); } catch { return; }
      if (payload?.type === 2 && payload?.payload?.conn_init_ack) {
        const ack = payload.payload.conn_init_ack;
        if (ack.success) { wsReady = true; resolveReady?.(); step(["Kênh điều khiển Vidu đã sẵn sàng", "Vidu control channel ready"]); return; }
        // WS_NOT_READY and friends: retry like the official quickstart.
        step([`Vidu chưa sẵn sàng (${ack.error_code || "thử lại"})`, `Vidu not ready yet (${ack.error_code || "retry"})`], false);
        retryRef.current = window.setTimeout(sendConnInit, 2000);
        return;
      }
      if (payload?.type === 6) { void finish("remote"); return; }
      if (payload?.type === 14) { flashNote(t("Nhân vật này chưa hỗ trợ đổi trang phục/bối cảnh trên hình", "This character can't visually change outfit/scene yet")); return; }
      if (payload?.type === 12) return;
      // Numeric transcription types are documented even when text nesting varies by version.
      if (payload?.type === 9) pacerRef.current?.userActivity(Date.now());
      // Type 10 frames arrive without speech too (e.g. right after conn_init); only frames
      // carrying assistant text count as speech, otherwise silence never accumulates.
      const transcript = payload?.payload?.transcription ?? payload?.payload?.transcript ?? payload?.payload?.text_msg ?? payload?.payload?.text ?? payload?.payload?.assistant_text;
      const text = String(transcript?.text ?? transcript?.content ?? payload?.text ?? payload?.content ?? '').trim();
      if (text) {
        const isUser = payload.type === 9 || transcript?.role === 'user';
        const who = isUser ? "Bạn" : companionName;
        transcriptRef.current.push(`${who}: ${text}`);
        if (isUser) pacerRef.current?.userActivity(Date.now());
        else {
          setCaption(text);
          if (captionTimerRef.current) window.clearTimeout(captionTimerRef.current);
          captionTimerRef.current = window.setTimeout(() => setCaption(""), Math.min(20000, Math.max(4000, text.split(/\s+/).length * 450)));
          pacerRef.current?.assistantActivity(Date.now(), true);
          speakingRef.current = true;
          if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
          // Transcription is not a playback-ended event: conservatively reserve speech time.
          speechTimerRef.current = window.setTimeout(() => { speakingRef.current = false; pacerRef.current?.assistantActivity(Date.now(), false); }, Math.min(25000, Math.max(6000, text.split(/\s+/).length * 500)));
        }
      }
    });
    ws.addEventListener("close", (event) => {
      traceSignal('closed', { code: event.code, clean: event.wasClean, ready: wsReady });
      if (!wsReady) rejectReady?.(new Error('signaling_closed'));
      step([`Kết nối tín hiệu đã đóng (mã ${event.code})`, `Signaling closed (code ${event.code})`], false);
      if (!endingRef.current && wsReady) void finish("remote");
    });
    ws.addEventListener("error", () => {
      traceSignal('socket_error', { readyState: ws.readyState, ready: wsReady });
      rejectReady?.(new Error('signaling_error'));
      step(["Lỗi kết nối tín hiệu", "Signaling relay error"], false);
      if (!wsReady && !endingRef.current) { clearWatchdog(); setStatusText(["Kết nối tín hiệu thất bại.", "Signaling connection failed."]); setPhase("failed"); teardown(); }
    });

    // 4. AliRTC media (loaded dynamically — never a static import).
    try {
      await withTimeout(loadAliRtcSdk(), 20000, "sdk_timeout");
      if (endingRef.current) return;
      step(["Đã tải thư viện video", "Video library loaded"]);
    } catch {
      setStatusText(["Không tải được thư viện gọi video. Kiểm tra mạng rồi thử lại.", "Could not load the video call library. Check your network and retry."]);
      setPhase("failed");
      teardown();
      return;
    }

    try {
      if (endingRef.current) return;
      const support = await window.AliRtcEngine.isSupported();
      if (endingRef.current) return;
      if (!support?.support) throw new Error("browser_unsupported");
      window.AliRtcEngine.setLogLevel(0);
      const engine = window.AliRtcEngine.getInstance();
      engineRef.current = engine;

      engine.on("bye", () => { if (!endingRef.current) void finish("remote"); });
      engine.on("videoSubscribeStateChanged", (userId: string, _old: number, next: number) => {
        if (next === 3 && remoteVideoRef.current) {
          try { engine.setRemoteViewConfig(remoteVideoRef.current, userId, 1); } catch { /* view binding failed */ }
          remoteVideoRef.current.play().catch(() => { /* autoplay needs a tap; controls stay visible */ });
        }
        if (next === 1) { try { engine.setRemoteViewConfig(null, userId, 1); } catch { /* already cleared */ } }
      });

      await engine.setChannelProfile?.("communication");
      await engine.setDefaultPublishLocalAudioStream?.(withMic);
      await engine.setDefaultPublishLocalVideoStream?.(withCamera);
      await engine.setDefaultSubscribeAllRemoteAudioStreams?.(true);
      await engine.setDefaultSubscribeAllRemoteVideoStreams?.(true);
      step(["Đang tham gia kênh RTC", "RTC join attempted"]);
      await withTimeout(engine.joinChannel(session.rtc.token, session.rtc.user_id), 20000, "rtc_join_timeout");
      if (endingRef.current) { try { engine.leaveChannel(); } catch { /* disposed */ } return; }
      step(["Đã tham gia kênh RTC", "RTC channel joined"]);

      if (withCamera && localVideoRef.current) {
        try {
          await engine.setLocalViewConfig?.(localVideoRef.current, 1);
          await engine.startPreview?.(1);
          await engine.publishLocalVideoStream?.(true);
        } catch {
          setCameraAllowed(false);
          setCameraOn(false);
          setCameraNotice(true);
        }
      }
      if (withMic) {
        try { await engine.publishLocalAudioStream?.(true); } catch { setMicAllowed(false); }
      }
      // Vidu starts its greeting after control initialization: subscribe to media first
      // so the user can actually hear the opening rather than losing it during SDK setup.
      mediaReady = true;
      sendConnInit();
      await withTimeout(signalingReady, 20000, 'signaling_ready_timeout');
    } catch (error) {
      console.error("alirtc join failed", error);
      clearWatchdog();
      step([`Bước video thất bại: ${error instanceof Error ? error.message : String(error)}`, `Video step failed: ${error instanceof Error ? error.message : String(error)}`], false);
      setStatusText(["Không vào được cuộc gọi, thử lại sau nha.", "Could not join the call, please try again."]);
      setPhase("failed");
      teardown();
      return;
    }

    // 5. Connected: start the clock and the per-minute credit heartbeat.
    if (endingRef.current || ws.readyState !== WebSocket.OPEN) return;
    startedAtRef.current = Date.now();
    const pacer = new CallConversationPacer(startedAtRef.current);
    pacerRef.current = pacer;
    // Opening is generated by Vidu's greeting_instruction, not a duplicate fake user message.
    pacer.next(startedAtRef.current);
    if (withMic) void monitorMic();
    pacingTimerRef.current = window.setInterval(() => {
      if (endingRef.current || document.hidden || ws.readyState !== WebSocket.OPEN) return;
      const action = pacer.next(Date.now());
      if (!action || action === 'opening') return;
      const content = action === 'pause' ? '[call_pause]' : '[call_presence]';
      ws.send(JSON.stringify({ type: 99, live_id: session.liveId, conn_id: connId, seq_id: ++seqRef.current,
        payload: { text_msg: { msg_id: crypto.randomUUID(), content, timestamp: Date.now() } } }));
      traceSignal('proactive_turn_requested', { action });
      // Control cues are never recorded as something the user said.
    }, 1000);
    clearWatchdog();
    step(["Cuộc gọi đã kết nối", "Call connected"]);
    setPhase("connected");
    setStatusText(null);
    clockRef.current = window.setInterval(() => setSeconds(Math.round((Date.now() - startedAtRef.current) / 1000)), 1000);
    heartbeatRef.current = window.setInterval(async () => {
      const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000);
      if (elapsed >= session.maxMinutes * 60) { void finish("user"); return; }
      try {
        const { remaining } = await recordVideoCallMinute({ data: { live_id: session.liveId } });
        if (remaining <= 0) void finish("credits");
      } catch { /* keep the call; next tick retries */ }
    }, 60000);
  }, [companionId, companionName, finish, onUpgradeNeeded, t, teardown, monitorMic]);

  // Typed input during the call: Vidu's control socket accepts text_msg (type 99)
  // on the same live session; the avatar answers aloud with lip-sync.
  function pushToAvatar(content: string): boolean {
    const ws = wsRef.current;
    if (!content || !ws || ws.readyState !== WebSocket.OPEN) return false;
    pacerRef.current?.userActivity(Date.now());
    seqRef.current += 1;
    ws.send(JSON.stringify({
      type: 99,
      live_id: liveIdRef.current,
      conn_id: connIdRef.current,
      seq_id: seqRef.current,
      payload: { text_msg: { msg_id: crypto.randomUUID(), content: content.slice(0, 500), timestamp: Date.now() } },
    }));
    return true;
  }

  // Call vision: every ~40s, a small camera frame becomes a scene note the avatar reacts to (only when the scene changes).
  const lastSceneRef = useRef("");
  useEffect(() => {
    if (phase !== "connected" || !cameraOn) return;
    const timer = window.setInterval(async () => {
      if (document.hidden || speakingRef.current) return;
      const video = localVideoRef.current?.querySelector("video");
      if (!video || !video.videoWidth) return;
      const scale = Math.min(1, 480 / video.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      try {
        const { note } = await describeCallFrame({ data: { image_data: canvas.toDataURL("image/jpeg", 0.65) } });
        if (!note || note === lastSceneRef.current || speakingRef.current) return;
        lastSceneRef.current = note;
        pushToAvatar(`[camera] Bạn vừa thấy qua camera: ${note}. Nếu đáng nói thì phản ứng tự nhiên một câu ngắn như đang gọi video thật.`);
      } catch { /* vision is optional */ }
    }, 40000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, cameraOn]);

  function sendSignal(type: number, payload: Record<string, unknown>): boolean {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    seqRef.current += 1;
    ws.send(JSON.stringify({ type, live_id: liveIdRef.current, conn_id: connIdRef.current, seq_id: seqRef.current, payload }));
    return true;
  }

  // Type 7 cuts the avatar's current speech instantly (cyber-xiaoya interrupt protocol).
  function interrupt() {
    if (sendSignal(7, { audio_interrupted: { live_id: liveIdRef.current } })) {
      setCaption("");
      speakingRef.current = false;
      pacerRef.current?.userActivity(Date.now());
    }
  }
  interruptRef.current = interrupt;

  function flashNote(text: string) {
    setStageNote(text);
    window.setTimeout(() => setStageNote(""), 2500);
  }

  function playGesture(id: string) {
    const g = GESTURES.find((x) => x.id === id);
    if (!g) return;
    const wait = gestureSchedRef.current.waitMs(id, Date.now());
    if (wait > 0) { flashNote(t(`Chờ ${Math.ceil(wait / 1000)} giây nữa nha`, `Wait ${Math.ceil(wait / 1000)}s`)); return; }
    gestureSchedRef.current.tryFire(id, Date.now());
    if (pushToAvatar(gestureCue(g))) transcriptRef.current.push(`(${companionName}: ${g.label[0]})`);
  }

  function applyLook(kind: "outfit" | "scene", look: Look) {
    // Reference-image switch (type 11); the spoken cue keeps the moment natural either way.
    sendSignal(11, { prompt_operation: { operation: "set", target: kind, prompt: look.prompt } });
    if (pushToAvatar(lookCue(kind, look))) flashNote(t(`${look.emoji} Đã gửi: ${look.label[0]}`, `${look.emoji} Sent: ${look.label[1]}`));
  }

  function sendText(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!pushToAvatar(content)) return;
    transcriptRef.current.push(`Bạn: ${content}`);
    setDraft("");
  }

  function sendTopic(topic: string) {
    if (pushToAvatar(topic)) transcriptRef.current.push(`Bạn: ${topic}`);
  }

  function onGiftSent(gift: Gift) {
    // Stage direction only: the gift is logged as an event, never as something the user said.
    pushToAvatar(giftCueText(gift));
    transcriptRef.current.push(`(Bạn tặng quà: ${gift.name[0]})`);
    setBurst((prev) => ({ id: Date.now(), gift, combo: prev && prev.gift.id === gift.id ? prev.combo + 1 : 1 }));
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setBurst(null), 3200);
  }

  useEffect(() => () => { if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current); }, []);

  async function enableMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      await engineRef.current?.publishLocalAudioStream?.(true);
      setMicAllowed(true);
      setMuted(false);
      void monitorMic();
    } catch {
      setStatusText(["Micro vẫn chưa bật — bạn cứ nhắn tiếp nhé.", "Mic still off — keep typing."]);
    }
  }

  useEffect(() => () => { teardown(); }, [teardown]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (next && micMonitorRef.current) {
      const monitor = micMonitorRef.current;
      window.clearInterval(monitor.timer); monitor.stream.getTracks().forEach(track => track.stop()); void monitor.context.close(); micMonitorRef.current = null;
    } else if (!next) void monitorMic();
    try { void engineRef.current?.publishLocalAudioStream?.(!next); } catch { /* engine gone */ }
  }

  function toggleCamera() {
    if (!cameraAllowed) return;
    const next = !cameraOn;
    setCameraOn(next);
    try { void engineRef.current?.publishLocalVideoStream?.(next); } catch { /* engine gone */ }
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return <div className="call-overlay" role="dialog" aria-label={t("Cuộc gọi video", "Video call")}>
    <div className="call-stage">
      <video ref={remoteVideoRef} className={phase === "connected" ? "call-remote" : "call-remote call-avatar-idle"} autoPlay playsInline />
      {phase !== "connected" && <div className="call-status">
        {phase === "connecting" && <LoaderCircle className="animate-spin" />}
        <strong>{companionName}</strong>
        {statusText && <p>{t(...statusText)}</p>}
        {steps.length > 0 && <ol className="call-steps">
          {steps.map((step, index) => <li key={index} data-ok={step.ok}>{step.ok ? "✓" : "✗"} {t(...step.label)}</li>)}
        </ol>}
      </div>}

      <div className="call-language"><LangToggle /></div>
      <span className="ai-chip call-ai-badge">AI</span>
      <div className="call-vignette" aria-hidden="true" />
      {phase === "connected" && <div className="call-hud">
        <span className="call-hud-name"><i className="call-live-dot" />{companionName}</span>
        <span className="call-hud-time">{mm}:{ss}</span>
      </div>}

      {cameraAllowed && <div className={`call-pip${cameraOn ? "" : " call-pip-off"}`}>
        <div ref={localVideoRef} className="call-pip-view" />
        <span className={cameraOn ? "cam-dot cam-dot-live" : "cam-dot"} aria-label={cameraOn ? t("Camera đang bật", "Camera on") : t("Camera đang tắt", "Camera off")} />
      </div>}

      {phase === "connected" && (cameraNotice || !micAllowed) && <p className="call-notice">
        {!micAllowed
          ? (statusText ? t(...statusText) : t("Micro đang tắt — nhắn bên dưới, cô ấy sẽ trả lời bằng giọng nói. Chạm biểu tượng micro để nói.", "Mic is off — type below and she'll answer out loud. Tap the mic icon to talk."))
          : t("Camera chưa được bật, vẫn có thể nghe và nói chuyện.", "Camera isn't on, you can still talk and listen.")}
      </p>}

      {phase === "explain" && <div className="call-explain">
        <Video size={28} />
        <h2>{t("Gọi video cùng", "Video call with")} {companionName}</h2>
        <p>{t("Cho phép camera và micro để trò chuyện tự nhiên nhất.", "Allow camera and microphone for the most natural call.")}</p>
        <p className="call-explain-sub">{t("Không muốn bật? Vẫn gọi được — bạn chỉ cần nhắn, cô ấy trả lời bằng giọng nói.", "Rather not? You can still call — just type and she'll answer out loud.")}</p>
        <div className="call-explain-actions">
          <Button variant="gradient" onClick={() => void connect()}>{t("Bắt đầu gọi", "Start call")}</Button>
          <Button variant="ghost" onClick={onClose}>{t("Để sau", "Not now")}</Button>
        </div>
      </div>}

      {phase === "failed" && <div className="call-explain">
        <PhoneOff size={28} />
        <h2>{t("Chưa gọi được", "Call didn't connect")}</h2>
        {statusText && <p>{t(...statusText)}</p>}
        <div className="call-explain-actions">
          <Button variant="gradient" onClick={() => void connect()}>{t("Thử lại", "Try again")}</Button>
          <Button variant="outline" onClick={onClose}><MessageSquareText />{t("Nhắn tin thay vì gọi", "Text instead")}</Button>
        </div>
      </div>}

      {phase === "ended" && <div className="call-explain">
        <h2>{t("Cuộc gọi đã kết thúc", "Call ended")}</h2>
        <p>{t("Tóm tắt cuộc gọi đã được lưu vào cuộc trò chuyện.", "A summary of the call was saved to your chat.")}</p>
        <div className="call-explain-actions">
          <Button variant="gradient" onClick={onClose}>{t("Quay lại trò chuyện", "Back to chat")}</Button>
        </div>
      </div>}

      {phase === "connected" && captionsOn && caption && <p className="call-caption" aria-live="polite">{caption}</p>}

      {burst && <GiftBurst key={burst.id} gift={burst.gift} combo={burst.combo}
        label={t(`Bạn đã tặng ${companionName} ${burst.gift.name[0].toLowerCase()} ${burst.gift.emoji}`, `You sent ${companionName} a ${burst.gift.name[1].toLowerCase()} ${burst.gift.emoji}`)} />}

      {phase === "connected" && <div className="call-dock-area">
        {!trayOpen && <div className="call-topics" role="list">
          {QUICK_TOPICS.map((topic) => <button key={topic[0]} type="button" role="listitem" className="call-topic" onClick={() => sendTopic(t(...topic))}>{t(...topic)}</button>)}
        </div>}

        {(typing || !micAllowed) && !trayOpen && <form className="call-text-bar" onSubmit={sendText}>
          <input
            value={draft}
            autoFocus={typing}
            onChange={(event) => { setDraft(event.target.value); pacerRef.current?.userActivity(Date.now()); }}
            maxLength={500}
            placeholder={t(`Nhắn cho ${companionName}...`, `Message ${companionName}...`)}
            aria-label={t("Nhắn trong lúc gọi", "Type during the call")}
          />
          <Button type="submit" variant="gradient" size="icon" disabled={!draft.trim()} aria-label={t("Gửi", "Send")}><Send /></Button>
        </form>}

        {stageOpen && !trayOpen && <div className="call-stage" role="group" aria-label={t("Sân khấu", "Stage")}>
          <div className="call-stage-tabs">
            {([["gesture", "Cử chỉ", "Gestures"], ["outfit", "Trang phục", "Outfits"], ["scene", "Bối cảnh", "Scenes"]] as const).map(([id, vi, en]) =>
              <button key={id} type="button" className={stageTab === id ? "active" : ""} onClick={() => setStageTab(id)}>{t(vi, en)}</button>)}
          </div>
          <div className="call-topics">
            {stageTab === "gesture" && GESTURES.map((g) => <button key={g.id} type="button" className="call-topic" onClick={() => playGesture(g.id)}>{g.emoji} {t(...g.label)}</button>)}
            {stageTab === "outfit" && OUTFITS.map((o) => <button key={o.id} type="button" className="call-topic" onClick={() => applyLook("outfit", o)}>{o.emoji} {t(...o.label)}</button>)}
            {stageTab === "scene" && SCENES.map((o) => <button key={o.id} type="button" className="call-topic" onClick={() => applyLook("scene", o)}>{o.emoji} {t(...o.label)}</button>)}
          </div>
          {stageNote && <p className="call-stage-note" aria-live="polite">{stageNote}</p>}
        </div>}

        {trayOpen && <GiftTray companionId={companionId} personaGender={personaGender} onSent={onGiftSent} onClose={() => setTrayOpen(false)} />}
      </div>}

      {(phase === "connected" || phase === "connecting") && <div className="call-controls">
        <Button variant="ghost" size="icon" className={`call-btn${!muted && micAllowed ? " call-btn-live" : ""}`} onClick={micAllowed ? toggleMute : () => void enableMic()} aria-label={!micAllowed ? t("Bật micro để nói", "Turn on mic to talk") : muted ? t("Bật micro", "Unmute") : t("Tắt micro", "Mute")}>
          {!micAllowed || muted ? <MicOff /> : <Mic />}
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" onClick={toggleCamera} disabled={!cameraAllowed} aria-label={cameraOn ? t("Tắt camera", "Turn camera off") : t("Bật camera", "Turn camera on")}>
          {cameraOn ? <Video /> : <VideoOff />}
        </Button>
        <Button variant="ghost" size="icon" className="call-btn call-btn-gift" disabled={phase !== "connected"} onClick={() => setTrayOpen((open) => !open)} aria-pressed={trayOpen} aria-label={t("Tặng quà", "Send a gift")}>
          <GiftIcon />
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" disabled={phase !== "connected"} onClick={() => { setStageOpen((on) => !on); setTrayOpen(false); }} aria-pressed={stageOpen} aria-label={t("Cử chỉ, trang phục, bối cảnh", "Gestures, outfits, scenes")}>
          <Hand />
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" disabled={phase !== "connected"} onClick={interrupt} aria-label={t("Ngắt lời", "Interrupt")} title={t("Ngắt lời", "Interrupt")}>
          <Square />
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" disabled={phase !== "connected"} onClick={() => { setTyping((on) => !on); setTrayOpen(false); }} aria-pressed={typing} aria-label={t("Nhắn tin", "Type a message")}>
          <Keyboard />
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" onClick={() => setCaptionsOn((on) => !on)} aria-pressed={captionsOn} aria-label={captionsOn ? t("Tắt phụ đề", "Turn captions off") : t("Bật phụ đề", "Turn captions on")}>
          {captionsOn ? <Captions /> : <CaptionsOff />}
        </Button>
        <Button variant="ghost" size="icon" className="call-btn" onClick={() => { void finish("user"); onClose(); }} aria-label={t("Chuyển sang nhắn tin", "Switch to text")}>
          <MessageSquareText />
        </Button>
        <Button variant="destructive" size="icon" className="call-btn call-btn-end" onClick={() => void finish("user")} aria-label={t("Kết thúc cuộc gọi", "End call")}>
          <PhoneOff />
        </Button>
      </div>}
    </div>
  </div>;
}

