// Central switch for guest/test mode.
// Set to false to restore the full login flow (login page, route guards, normal limits).
export const TEST_GUEST_MODE = true;

// Archived reply-helper experience. Keep false for the companion-only product.
export const REPLY_HELPER_ENABLED = false;

// On-screen debug panel (errors, route, session, overlays, navigation) — hidden.
export const DEBUG = false;

// Minimum hours since the last message before a welcome-back greeting is sent.
// Lower this (e.g. 0.02) to test the greeting quickly.
export const WELCOME_BACK_HOURS = 6;

// Companion voice notes and "Listen" playback in chat (Cartesia Sonic-3).
export const VOICE_FEATURE_ENABLED = true;

// Vidu S2 realtime video calls.
export const VIDEO_CALL_ENABLED = true;
// Credit unit: 1 credit = 1,000 VND.
export const VND_PER_CREDIT = 1000;
// Overage beyond a pass's included minutes: 16 credits = 16,000 VND per minute.
export const VIDEO_CREDIT_COST_PER_MINUTE = 16;
export const VIDEO_CALL_FREE_MINUTES_PER_MONTH = 5; // free-tier monthly allowance
export const VIDEO_CALL_MAX_MINUTES = 30; // hard cap per call

// Voice providers currently in use. Set to ["cartesia", "elevenlabs", ...] to enable more.
// Only profiles from these providers are selectable/playable; other adapters stay dormant.
export const ACTIVE_VOICE_PROVIDERS: string[] = ["cartesia"];

// Default engine for companion replies (also shown in admin reporting).
// Runs directly on the project's own GEMINI_API_KEY via Google AI Studio;
// the Lovable AI gateway is only a fallback when Google declines a request.
export const COMPANION_MODEL = "google/gemini-3.5-flash";
// Photo turns and background notes (photo captions, memory, summaries) use the fastest model,
// so a picture gets a reply in a few seconds instead of waiting on the main model.
export const FAST_MODEL = "google/gemini-3-flash-preview";

// Model comparison. null = COMPANION_MODEL for everyone.
// Setting a model id here switches companion replies for ALL users — prefer the
// per-admin session override on /app/admin/personas, which only affects your own messages.
export const TEST_MODEL_OVERRIDE: string | null = null;

// Models the admin override may pick. Claude uses Messages; Gemini uses Google AI Studio directly.
export const COMPARE_MODELS: string[] = [
  "google/gemini-3.5-flash",
  "google/gemini-3.1-pro-preview",
  "anthropic/claude-sonnet-5",
  "anthropic/claude-opus-5",
  "anthropic/claude-opus-5-5",
  "anthropic/claude-fable-5-1",
  "anthropic/claude-haiku-4-5",
];

export const MODEL_LABELS: Record<string, string> = {
  "openai/gpt-6-astra": "Astra",
  "google/gemini-3.5-flash": "Gemini 3.5 Flash",
  "google/gemini-3.1-pro-preview": "Gemini 3.1 Pro",
  "anthropic/claude-sonnet-5": "Claude Sonnet 5",
  "anthropic/claude-opus-5": "Claude Opus 5",
  "anthropic/claude-opus-5-5": "Claude Opus 5.5",
  "anthropic/claude-fable-5-1": "Claude Fable 5.1",
  "anthropic/claude-haiku-4-5": "Claude Haiku 4.5",
};

export const MODEL_OVERRIDE_STORAGE_KEY = "tangpt-model-override";

/** Admin's per-session override (browser only). */
export function readModelOverride(): string | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(MODEL_OVERRIDE_STORAGE_KEY);
  return value && COMPARE_MODELS.includes(value) ? value : null;
}

