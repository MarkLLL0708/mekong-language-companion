import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ADMIN_USER_IDS } from "./tangpt-admin";
import { COMPANION_MODEL, COMPARE_MODELS } from "./tangpt-config";
import { COMPANION_JSON_REPAIR } from "./companion-json";
import { askModel, type Turn } from "./companion.functions";
import { buildSystemPrompt, type CompanionPersona } from "./companion.prompt";
import {
  EVAL_DEFAULT_ENGINE,
  EVAL_SCENARIOS,
  buildJudgePrompt,
  extractEvalMessages,
  parseJudgeResult,
  type EvalTranscriptTurn,
  type JudgeResult,
} from "./evaluation";

const DEFAULT_MODEL = COMPANION_MODEL;
const JUDGE_MODEL = "anthropic/claude-sonnet-5";
export const EVAL_MODELS: string[] = [DEFAULT_MODEL, ...COMPARE_MODELS];

const REGION_LABELS: Record<string, string> = {
  bac: "Miền Bắc (Hà Nội)",
  nam: "Miền Nam (Sài Gòn)",
  trung: "Miền Trung",
  tay: "Miền Tây (Cần Thơ)",
};

export class EvalError extends Error {
  constructor(public code: "forbidden" | "not_found" | "missing_key" | "ai_unavailable" | "bad_input") {
    super(code);
  }
}

type SupabaseLike = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown }>;
  from: (table: string) => any;
};

async function requireAdmin(supabase: SupabaseLike, userId: string) {
  if (ADMIN_USER_IDS.includes(userId)) return;
  const { data: ok } = await supabase.rpc("is_persona_admin", { _user_id: userId });
  if (!ok) throw new EvalError("forbidden");
}

export type EvalRunResult = {
  id: string | null;
  model: string;
  scenario_id: string;
  scenario_label: string;
  scores: Record<string, number>;
  notes: Record<string, string>;
  overall_comment: string;
  transcript: EvalTranscriptTurn[];
};

export type RunEvaluationInput = { persona_slug: string; models: string[]; scenario_ids: string[] };

/** Admin-only: run scripted Vietnamese scenarios against chosen models, judge, and store results. */
export const runEvaluation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: RunEvaluationInput) => data)
  .handler(async ({ data, context }): Promise<{ results: EvalRunResult[] }> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new EvalError("missing_key");
    const { supabase, userId } = context as unknown as { supabase: SupabaseLike; userId: string };
    await requireAdmin(supabase, userId);

    const models = (data.models ?? []).filter((model) => EVAL_MODELS.includes(model)).slice(0, 3);
    const scenarios = EVAL_SCENARIOS.filter((scenario) => (data.scenario_ids ?? []).includes(scenario.id)).slice(0, 5);
    if (!models.length || !scenarios.length) throw new EvalError("bad_input");

    const { data: persona } = await supabase
      .from("personas")
      .select("slug, name, region, city, job, age_vibe, personality, persona_gender, character_romance_style")
      .eq("slug", data.persona_slug)
      .maybeSingle();
    if (!persona) throw new EvalError("not_found");

    const companion: CompanionPersona = {
      name: persona.name,
      region: persona.region,
      city: persona.city ?? "",
      job: persona.job ?? "",
      age_vibe: persona.age_vibe,
      personality: persona.personality ?? "",
      persona_gender: persona.persona_gender,
      persona_style: "Nhẹ nhàng",
      address_self: "mình",
      address_other: "bạn",
      memory_summary: "",
      mode: "Trò chuyện",
      chat_language: "vi",
      user_gender: "",
      target_gender: "",
      character_romance_style: persona.character_romance_style ?? "",
    };
    // Same production prompt the app uses; evaluated as a male user (the target audience).
    const system = buildSystemPrompt(companion, "male", null, EVAL_DEFAULT_ENGINE);
    const personaDescription = `${persona.age_vibe} tuổi, ${persona.job || "công việc bình thường"}, tính cách: ${persona.personality || "dịu dàng"}.`;
    const personaRegion = REGION_LABELS[persona.region] ?? persona.region;

    const results: EvalRunResult[] = [];
    for (const model of models) {
      for (const scenario of scenarios) {
        const transcript: EvalTranscriptTurn[] = [];
        for (const userText of scenario.user_turns) {
          const turns: Turn[] = [...transcript.map((t) => ({ role: t.role, content: t.content })), { role: "user", content: userText }];
          let raw = await askModel(apiKey, system, turns, model);
          let messages = extractEvalMessages(raw);
          if (!messages && raw.trim()) {
            raw = await askModel(apiKey, system, [...turns, { role: "user", content: COMPANION_JSON_REPAIR }], model);
            messages = extractEvalMessages(raw);
          }
          if (!messages) {
            console.error(`[eval] persona reply unparseable model=${model} scenario=${scenario.id} persona=${persona.slug} raw=${raw.slice(0, 300)}`);
            throw new EvalError("ai_unavailable");
          }
          transcript.push({ role: "user", content: userText }, { role: "assistant", content: messages.join("\n") });
        }

        const judgeSystem = buildJudgePrompt({
          personaName: persona.name,
          personaRegion,
          personaDescription,
          scenario,
          transcript,
        });
        const judgeTurns: Turn[] = [{ role: "user", content: "Hãy chấm điểm hội thoại trên theo đúng định dạng JSON đã yêu cầu." }];
        let judgeRaw = await askModel(apiKey, judgeSystem, judgeTurns, JUDGE_MODEL);
        let judged: JudgeResult | null = parseJudgeResult(judgeRaw);
        if (!judged && judgeRaw.trim()) {
          judgeRaw = await askModel(apiKey, judgeSystem, [...judgeTurns, { role: "user", content: COMPANION_JSON_REPAIR }], JUDGE_MODEL);
          judged = parseJudgeResult(judgeRaw);
        }
        if (!judged) {
          console.error(`[eval] judge reply unparseable model=${model} scenario=${scenario.id} persona=${persona.slug} raw=${judgeRaw.slice(0, 300)}`);
          throw new EvalError("ai_unavailable");
        }

        const { data: row } = await supabase
          .from("evaluation_runs")
          .insert({
            created_by: userId,
            persona_slug: persona.slug,
            model,
            scenario_id: scenario.id,
            scenario_label: scenario.label,
            scores: judged.scores,
            notes: judged.notes,
            overall_comment: judged.overall_comment,
            transcript,
            judge_model: JUDGE_MODEL,
          })
          .select("id")
          .single();

        results.push({
          id: (row as { id: string } | null)?.id ?? null,
          model,
          scenario_id: scenario.id,
          scenario_label: scenario.label,
          scores: judged.scores,
          notes: judged.notes,
          overall_comment: judged.overall_comment,
          transcript,
        });
      }
    }
    return { results };
  });

export type EvalRunRow = {
  id: string;
  created_at: string;
  persona_slug: string;
  model: string;
  scenario_id: string;
  scenario_label: string;
  scores: Record<string, number>;
  notes: Record<string, string>;
  overall_comment: string;
  transcript: EvalTranscriptTurn[];
  judge_model: string;
};

/** Admin-only: recent stored evaluation runs, newest first. */
export const listEvaluationRuns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ runs: EvalRunRow[] }> => {
    const { supabase, userId } = context as unknown as { supabase: SupabaseLike; userId: string };
    await requireAdmin(supabase, userId);
    const { data } = await supabase
      .from("evaluation_runs")
      .select("id, created_at, persona_slug, model, scenario_id, scenario_label, scores, notes, overall_comment, transcript, judge_model")
      .order("created_at", { ascending: false })
      .limit(60);
    return { runs: (data as EvalRunRow[]) ?? [] };
  });
