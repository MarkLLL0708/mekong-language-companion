// Which Vietnamese voice each character uses for chat voice notes.
// Voice IDs are Cartesia Sonic-3 Vietnamese voices; each one's accent was checked by listening tests
// (north = Hà Nội, south = Sài Gòn). No central-accent voices exist yet, so central characters
// use the closest soft voice until one is added.
import type { PersonaGender, Region } from "./voice-style";

export type PersonaVoice = { voice_id: string; accent: Region; label: string; speed: number; style: string };

export const CARTESIA_VI = {
  hoa: { id: "66dd66aa-0d97-4bc0-be78-e0560923ceef", accent: "north" as Region, gender: "female" as PersonaGender },
  lien: { id: "8e8f222d-c817-4cc5-822b-8bf76ca7e98d", accent: "north" as Region, gender: "female" as PersonaGender },
  xia: { id: "b8cd71e3-bc14-4538-a530-d6314731c036", accent: "north" as Region, gender: "female" as PersonaGender },
  huong: { id: "b1ef4710-125e-4304-923e-ec243fbe0f9c", accent: "south" as Region, gender: "female" as PersonaGender },
  tram: { id: "882d4b0b-d812-4252-8cd4-fbe25cb09f61", accent: "south" as Region, gender: "female" as PersonaGender },
  duy: { id: "e866be38-7625-494b-99fe-cc0b45488043", accent: "south" as Region, gender: "male" as PersonaGender },
  hai: { id: "311de63c-7fb4-4a21-b920-a006550b3c98", accent: "south" as Region, gender: "male" as PersonaGender },
  minh: { id: "0e58d60a-2f1a-4252-81bd-3db6af45fb41", accent: "north" as Region, gender: "male" as PersonaGender },
  bao: { id: "4aed132b-81d7-4afb-b0a5-487ca91a37a4", accent: "north" as Region, gender: "male" as PersonaGender },
} as const;

type VoiceKey = keyof typeof CARTESIA_VI;
const v = (key: VoiceKey, label: string, speed: number, style: string): PersonaVoice =>
  ({ voice_id: CARTESIA_VI[key].id, accent: CARTESIA_VI[key].accent, label, speed, style });

/** Per-character voices, keyed by persona slug. Every character gets its own voice where possible. */
export const PERSONA_VOICES: Record<string, PersonaVoice> = {
  "linh-ha-noi": v("hoa", "Linh · Hà Nội", 0.95, "soft, close to the mic, gentle Hanoi warmth"),
  hoang: v("duy", "Hoàng · Sài Gòn", 0.92, "low, unhurried, cool and a little teasing, Saigon ease"),
  vy: v("huong", "Vy · Sài Gòn", 1, "bright, playful Saigon sweetness"),
  ngoc: v("xia", "Ngọc · Huế", 0.9, "very soft, slow and tender"),
  my: v("lien", "My · Đà Nẵng", 1, "direct, clear, friendly"),
  "minh-da-nang": v("minh", "Minh · Đà Nẵng", 1, "easygoing and friendly"),
  "quan-can-tho": v("hai", "Quân · Cần Thơ", 0.95, "warm, relaxed southern drawl"),
  khoi: v("bao", "Khôi · Đà Nẵng", 1.05, "cheeky, upbeat"),
};

// Companion rows store Vietnamese region keys.
const REGION_KEYS: Record<string, Region> = { bac: "north", nam: "south", trung: "central", tay: "mekong", north: "north", south: "south", central: "central", mekong: "mekong" };

/** Regional fallback when a character has no voice of its own. Mekong uses southern voices. */
export function regionalVoice(gender: PersonaGender | string | null | undefined, region: string | null | undefined): PersonaVoice {
  const r = REGION_KEYS[region ?? ""] ?? "south";
  const male = gender === "male";
  if (r === "north") return male ? v("bao", "Northern male", 1, "") : v("lien", "Northern female", 1, "");
  if (r === "central") return male ? v("minh", "Central male", 1, "") : v("xia", "Central female", 0.95, "");
  return male ? v("hai", "Southern male", 1, "") : v("tram", "Southern female", 1, "");
}

/** The voice a character speaks with: their own voice first, otherwise one matching gender and region. */
export function voiceFor(slug: string | null | undefined, gender: PersonaGender | string | null | undefined, region: string | null | undefined): PersonaVoice {
  return (slug && PERSONA_VOICES[slug]) || regionalVoice(gender, region);
}
