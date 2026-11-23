/** Repair only successful, nonempty generations; provider failures/refusals are terminal. */
export async function withCompanionJsonRetry<T>(
  generate: (repair: boolean) => Promise<string>,
  parse: (raw: string) => T | null,
) {
  let raw = await generate(false);
  let parsed = parse(raw);
  let retried = false;
  if (!parsed && raw.trim()) {
    retried = true;
    raw = await generate(true);
    parsed = parse(raw);
  }
  return { raw, parsed, retried };
}

export const COMPANION_JSON_REPAIR = "Respond with ONLY valid JSON, following the output structure already specified. Do not include markdown or text outside the JSON object.";