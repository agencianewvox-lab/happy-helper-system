export type ContextFinding = {
  group_id: string;
  source_id?: string;
  owner_id?: string;
  open_with_context?: boolean;
  confidence: "alta" | "media";
  type: string;
  message: string;
  suggested_action: string;
  timestamp: string;
};

export function automaticPendingRows(findings: ContextFinding[], activeSince: unknown) {
  const activation = typeof activeSince === "string" ? Date.parse(activeSince) : NaN;
  if (!Number.isFinite(activation)) return [];
  const records = new Map<string, {
    group_id: string; source_message_id: string; assignee_user_id: string; term: string;
    evidence: string; proposed_action: string; requested_at: string; status: string; resolved: boolean;
  }>();
  for (const item of findings) {
    const received = Date.parse(item.timestamp);
    if (!item.open_with_context || item.confidence !== "alta" || !item.source_id || !item.owner_id ||
        !item.message.trim() || !item.suggested_action.trim() || !Number.isFinite(received) || received < activation) continue;
    const key = JSON.stringify([item.group_id, item.source_id]);
    if (!records.has(key)) records.set(key, {
      group_id: item.group_id, source_message_id: item.source_id, assignee_user_id: item.owner_id,
      term: item.type === "Demanda" ? "demanda" : "pergunta sem resposta",
      evidence: item.message.slice(0, 600), proposed_action: item.suggested_action.slice(0, 240),
      requested_at: item.timestamp, status: "pendente", resolved: false,
    });
  }
  return [...records.values()];
}
