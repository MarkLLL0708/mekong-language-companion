import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildStyleInstruction, regionFallbacks, type PersonaGender, type Region } from "./voice-style";
import { ACTIVE_VOICE_PROVIDERS, VOICE_FEATURE_ENABLED } from "./tangpt-config";
import { voiceFor } from "./persona-voices";

export type VoiceTtsInput = {
  text: string;
  companion_id?: string;
  profile_id?: string;
  region?: Region;
  persona_gender?: PersonaGender;
  age_vibe?: "genz" | "27_35";
  late_night?: boolean;
  persona_slug?: string;
  language?: "vi" | "en";
};

export type VoiceTtsPayload = {
  audio_base64: string;
  content_type: string;
  profile_id: string;
  provider: string;
  latency_ms: number;
};

export class VoiceTtsError extends Error {
  constructor(public code: "voice_disabled" | "missing_key" | "no_profile" | "bad_voice_id" | "provider_failed" | "empty_text") {
    super(code);
  }
}

type ProfileRow = {
  id: string;
  provider: string;
  voice_id: string;
  persona_gender: string;
  region: string;
  age_vibe: string;
  style_prompt: string;
  speed: number | string;
  active: boolean;
};

// Companions store Vietnamese region keys; voice profiles use English ones.
const REGION_MAP: Record<string, Region> = { bac: "north", nam: "south", trung: "central", tay: "mekong", north: "north", south: "south", central: "central", mekong: "mekong" };
function normalizeRegion(value: string | null | undefined, fallback: Region): Region {
  return (value && REGION_MAP[value]) || fallback;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// Gemini prebuilt voices used while Cartesia has no key.
const GEMINI_VOICES: Record<string, string> = { "linh-ha-noi": "Aoede", vy: "Leda", ngoc: "Kore", my: "Zephyr", hoang: "Charon", "minh-da-nang": "Puck", "quan-can-tho": "Fenrir", khoi: "Orus" };
function geminiVoice(slug: string | null, gender: PersonaGender): string {
  return (slug && GEMINI_VOICES[slug]) || (gender === "male" ? "Puck" : "Kore");
}

function personaProfile(slug: string | null, gender: PersonaGender, region: Region, ageVibe: string): ProfileRow {
  const voice = voiceFor(slug, gender, region);
  return {
    id: slug ? `persona-${slug}` : `regional-${gender}-${region}`,
    provider: ACTIVE_VOICE_PROVIDERS[0] === "cartesia" ? "cartesia" : "gemini",
    voice_id: ACTIVE_VOICE_PROVIDERS[0] === "cartesia" ? voice.voice_id : geminiVoice(slug, gender),
    persona_gender: gender,
    region: voice.accent,
    age_vibe: ageVibe,
    style_prompt: voice.style || "intimate, close to the mic, relaxed and unhurried",
    speed: voice.speed,
    active: true,
  };
}

export const voiceTts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: VoiceTtsInput) => input)
  .handler(async ({ data, context }): Promise<VoiceTtsPayload> => {
    if (!VOICE_FEATURE_ENABLED) throw new VoiceTtsError("voice_disabled");
    const text = (data.text ?? "").trim().slice(0, 900);
    if (!text) throw new VoiceTtsError("empty_text");

    const { supabase } = context;
    const { supabaseAdmin: voiceReader } = await import("@/integrations/supabase/client.server");
    let gender: PersonaGender = data.persona_gender ?? "female";
    let region: Region = normalizeRegion(data.region, "south");
    let ageVibe = data.age_vibe ?? "genz";
    let profile: ProfileRow | null = null;
    let slug: string | null = data.persona_slug ? String(data.persona_slug).slice(0, 60) : null;

    if (data.companion_id) {
      const { data: companion } = await supabase
        .from("companions")
        .select("voice_profile_id, persona_gender, region, age_vibe, persona_slug")
        .eq("id", data.companion_id)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!companion) throw new Error("not_found");
      if (companion) {
        gender = (companion.persona_gender as PersonaGender) || gender;
        region = normalizeRegion(companion.region, region);
        slug = companion.persona_slug || null;
        if (companion.voice_profile_id) {
          const { data: row } = await voiceReader
            .from("voice_profiles")
            .select("*")
            .eq("id", companion.voice_profile_id)
            .eq("active", true)
            .in("provider", ACTIVE_VOICE_PROVIDERS)
            .maybeSingle();
          profile = (row as ProfileRow | null) ?? null;
        }
      }
      if (!profile?.voice_id || profile.voice_id === "REPLACE_WITH_VOICE_ID") profile = personaProfile(slug, gender, region, ageVibe);
    }

    if (!profile && data.profile_id) {
      const { data: row } = await voiceReader.from("voice_profiles").select("*").eq("id", data.profile_id).eq("active", true).in("provider", ACTIVE_VOICE_PROVIDERS).maybeSingle();
      profile = (row as ProfileRow | null) ?? null;
    }

    if (!profile) {
      const regions = regionFallbacks(region);
      const { data: rows } = await voiceReader
        .from("voice_profiles")
        .select("*")
        .eq("active", true)
        .in("provider", ACTIVE_VOICE_PROVIDERS);
      const all = (rows ?? []) as ProfileRow[];
      // prefer same gender + region, but never fail when nothing matches exactly
      const byGender = all.filter((row) => row.persona_gender === gender);
      const genderPool = byGender.length ? byGender : all;
      const byRegion = genderPool.filter((row) => regions.includes(row.region as Region));
      const list = byRegion.length ? byRegion : genderPool;
      const usable = list.filter((row) => row.voice_id && row.voice_id !== "REPLACE_WITH_VOICE_ID");
      const pool = usable.length ? usable : list;
      const score = (row: ProfileRow) =>
        (row.region === region ? 2 : 0) + (row.age_vibe === ageVibe ? 1 : 0);
      profile = pool.sort((a, b) => score(b) - score(a))[0] ?? null;
    }

    // Never fall back to a non-Vietnamese voice: use the character's own or a regional Vietnamese voice.
    if (!profile || !profile.voice_id || profile.voice_id === "REPLACE_WITH_VOICE_ID") profile = personaProfile(slug, gender, region, ageVibe);

    const { getAdapter, adapterReady, VoiceError, withLateNight } = await import("./voice-tts.server");
    if (!adapterReady(profile.provider)) throw new VoiceTtsError("missing_key");

    const lateNight = data.late_night === true;
    const style = withLateNight(
      buildStyleInstruction(
        (profile.persona_gender as PersonaGender) || gender,
        (profile.region as Region) || region,
        profile.style_prompt ?? "",
      ),
      lateNight,
    );

    const started = Date.now();
    try {
      const result = await getAdapter(profile.provider).synthesize({
        text,
        voice_id: profile.voice_id,
        style_prompt: style,
        speed: Number(profile.speed ?? 1) || 1,
        late_night: lateNight,
        language: data.language === "en" ? "en" : "vi",
      });
      return {
        audio_base64: toBase64(result.bytes),
        content_type: result.contentType,
        profile_id: profile.id,
        provider: profile.provider,
        latency_ms: Date.now() - started,
      };
    } catch (error) {
      if (error instanceof VoiceError) throw new VoiceTtsError(error.code === "unknown_provider" ? "provider_failed" : error.code);
      console.error("voice-tts failed", error);
      throw new VoiceTtsError("provider_failed");
    }
  });

/** Blind-test choices expose labels only, never provider voice mappings or instructions. */
export const listVoiceChoices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { region: string; persona_gender: string }) => {
    if (!["north", "south", "central", "mekong"].includes(data.region) || !["female", "male", "nonbinary"].includes(data.persona_gender)) throw new Error("invalid");
    return data;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.from("voice_profiles")
      .select("id, label, provider, voice_id").eq("active", true)
      .eq("region", data.region).eq("persona_gender", data.persona_gender)
      .in("provider", ACTIVE_VOICE_PROVIDERS).limit(50);
    if (error) throw new Error("voice_unavailable");
    return (rows ?? []).map(({ voice_id, ...row }) => ({ ...row, configured: Boolean(voice_id && voice_id !== "REPLACE_WITH_VOICE_ID") }));
  });
