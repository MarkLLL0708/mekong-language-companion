/** Allowlisted protocol metadata only: never tickets, tokens, transcripts or URLs. */
export function signalingFrameMetadata(data: unknown) {
  if (typeof data !== "string") return { encoding: "binary" };
  try {
    const frame = JSON.parse(data);
    const ack = frame?.payload?.conn_init_ack;
    return {
      encoding: "json",
      type: typeof frame?.type === "number" ? frame.type : null,
      ...(typeof ack?.success === "boolean" ? { ackSuccess: ack.success } : {}),
    };
  } catch {
    return { encoding: "non-json" };
  }
}