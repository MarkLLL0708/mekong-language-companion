import { useEffect, useMemo, useState } from "react";
import { FlaskConical, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listAllPersonas, type PersonaRow } from "@/lib/tangpt-personas";
import { EVAL_DIMENSIONS, EVAL_SCENARIOS } from "@/lib/evaluation";
import { EVAL_MODELS, listEvaluationRuns, runEvaluation, type EvalRunResult } from "@/lib/evaluation.functions";
import { COMPANION_MODEL, MODEL_LABELS } from "@/lib/tangpt-config";

function modelLabel(model: string) {
  return MODEL_LABELS[model] ?? model;
}

function averageScore(scores: Record<string, number>) {
  const values = EVAL_DIMENSIONS.map((dim) => scores[dim.key] ?? 0);
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function ScoreBar({ label, labelEn, score, note }: { label: string; labelEn: string; score: number; note: string }) {
  const percent = (score / 5) * 100;
  const tone = score >= 4 ? "bg-emerald-400" : score >= 3 ? "bg-amber-400" : "bg-rose-400";
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span>{label} <span className="text-muted-foreground">· {labelEn}</span></span>
        <span className="font-semibold">{score}/5</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function RunCard({ run }: { run: EvalRunResult }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <div>
          <strong className="text-sm">{modelLabel(run.model)}</strong>
          <span className="text-xs text-muted-foreground"> · {run.scenario_label}</span>
        </div>
        <span className="text-sm font-semibold">{averageScore(run.scores).toFixed(1)}/5</span>
      </div>
      <div className="space-y-2">
        {EVAL_DIMENSIONS.map((dim) => (
          <ScoreBar key={dim.key} label={dim.label} labelEn={dim.label_en} score={run.scores[dim.key] ?? 0} note={run.notes[dim.key] ?? ""} />
        ))}
      </div>
      {run.overall_comment && <p className="text-sm italic text-muted-foreground">“{run.overall_comment}”</p>}
      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground">Xem hội thoại · View transcript</summary>
        <div className="mt-2 space-y-1.5 rounded-lg bg-muted/50 p-3">
          {run.transcript.map((turn, index) => (
            <p key={index} className={turn.role === "user" ? "text-muted-foreground" : ""}>
              <strong>{turn.role === "user" ? "Người dùng" : "Nhân vật"}:</strong> {turn.content}
            </p>
          ))}
        </div>
      </details>
    </div>
  );
}

export function EvaluationPanel() {
  const [personas, setPersonas] = useState<PersonaRow[] | null>(null);
  const [personaSlug, setPersonaSlug] = useState("");
  const [models, setModels] = useState<string[]>([COMPANION_MODEL]);
  const [scenarioIds, setScenarioIds] = useState<string[]>(EVAL_SCENARIOS.map((s) => s.id));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<EvalRunResult[]>([]);
  const [pastRuns, setPastRuns] = useState<EvalRunResult[]>([]);

  useEffect(() => {
    listAllPersonas().then((rows) => {
      setPersonas(rows);
      if (rows.length && !personaSlug) setPersonaSlug(rows[0]!.slug);
    });
    listEvaluationRuns()
      .then(({ runs }) => setPastRuns(runs.map((run) => ({ ...run, id: run.id }))))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalRuns = useMemo(() => models.length * scenarioIds.length, [models, scenarioIds]);

  function toggle(list: string[], value: string, setter: (next: string[]) => void, max = Infinity) {
    if (list.includes(value)) setter(list.filter((item) => item !== value));
    else if (list.length < max) setter([...list, value]);
  }

  async function run() {
    if (running || !personaSlug || !models.length || !scenarioIds.length) return;
    setRunning(true);
    setError("");
    try {
      const { results: fresh } = await runEvaluation({ data: { persona_slug: personaSlug, models, scenario_ids: scenarioIds } });
      setResults(fresh);
      setPastRuns((current) => [...fresh, ...current]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "run_failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="tab-page">
      <div className="page-title">
        <span>ĐÁNH GIÁ · EVALUATION</span>
        <h1>Chấm điểm nhân vật</h1>
      </div>
      <p className="text-sm text-muted-foreground">
        Chạy các kịch bản tiếng Việt cố định với từng model, rồi chấm theo 8 chiều (phương pháp TwinBench + tiêu chí phương ngữ ViAlectBench). Kết quả được lưu lại để so sánh sau mỗi lần chỉnh prompt.
      </p>

      <div className="rounded-xl border border-border bg-card p-4 space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-medium">Nhân vật · Persona</span>
          <select
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            value={personaSlug}
            onChange={(event) => setPersonaSlug(event.target.value)}
          >
            {(personas ?? []).map((persona) => (
              <option key={persona.id} value={persona.slug}>{persona.name} — {persona.region}</option>
            ))}
          </select>
        </label>

        <div className="space-y-1">
          <span className="text-xs font-medium">Models (tối đa 3)</span>
          <div className="flex flex-wrap gap-2">
            {EVAL_MODELS.map((model) => (
              <label key={model} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs">
                <input
                  type="checkbox"
                  checked={models.includes(model)}
                  onChange={() => toggle(models, model, setModels, 3)}
                />
                {modelLabel(model)}
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-medium">Kịch bản · Scenarios</span>
          <div className="flex flex-wrap gap-2">
            {EVAL_SCENARIOS.map((scenario) => (
              <label key={scenario.id} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs" title={scenario.purpose}>
                <input
                  type="checkbox"
                  checked={scenarioIds.includes(scenario.id)}
                  onChange={() => toggle(scenarioIds, scenario.id, setScenarioIds)}
                />
                {scenario.label}
              </label>
            ))}
          </div>
        </div>

        <Button variant="gradient" onClick={run} disabled={running || !personaSlug || !models.length || !scenarioIds.length}>
          {running ? <FlaskConical className="animate-pulse" /> : <Play />}
          {running ? `Đang chạy ${totalRuns} lượt… (vài phút)` : `Chạy đánh giá (${totalRuns} lượt)`}
        </Button>
        {error && <p className="text-xs text-rose-400">Lỗi: {error}</p>}
      </div>

      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Kết quả vừa chạy</h2>
          {results.map((run, index) => <RunCard key={run.id ?? index} run={run} />)}
        </div>
      )}

      {pastRuns.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Lịch sử đánh giá</h2>
          {pastRuns.map((run, index) => <RunCard key={run.id ?? `past-${index}`} run={run} />)}
        </div>
      )}
    </section>
  );
}
