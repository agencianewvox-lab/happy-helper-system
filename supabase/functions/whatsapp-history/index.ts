import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";
import { authCors, authFailure, requireStaff } from "../_shared/staff-auth.ts";
import { eventRowId, incomingMessage } from "../_shared/incoming-message.ts";
import { EVOLUTION_BASE, PANEL_WHATSAPP_INSTANCE } from "../_shared/panel-evolution.ts";

const pageSize = 75;
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { ...authCors, "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: authCors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  try {
    const { profile } = await requireStaff(req);
    if (!profile.is_master) return reply({ error: "master_only" }, 403);
  } catch (error) {
    return authFailure(error);
  }
  try {
    const input = await req.json().catch(() => null);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } });
    if (input?.action === "groups") {
      const { data, error } = await db.from("whatsapp_grupos").select("group_id").order("group_id");
      if (error) return reply({ error: "group_lookup_failed" }, 503);
      return reply({ groups: data.map(row => row.group_id).filter(id => /^\d+(?:-\d+)?@g\.us$/.test(id)) });
    }
    const group = input?.group;
    const page = input?.page;
    if (typeof group !== "string" || !/^\d+(?:-\d+)?@g\.us$/.test(group) || !Number.isSafeInteger(page) || page < 1) {
      return reply({ error: "invalid_input" }, 400);
    }
    const registered = await db.from("whatsapp_grupos").select("id").eq("group_id", group).maybeSingle();
    if (registered.error) return reply({ error: "group_lookup_failed" }, 503);
    if (!registered.data) return reply({ error: "unregistered_group" }, 404);
    const key = Deno.env.get("EVOLUTION_API_KEY");
    if (!key) return reply({ error: "provider_key_missing" }, 503);
    const response = await fetch(EVOLUTION_BASE + "/chat/findMessages/" + encodeURIComponent(PANEL_WHATSAPP_INSTANCE), {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ where: { key: { remoteJid: group } }, offset: pageSize, page }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return reply({ error: "provider_history_unavailable", providerStatus: response.status }, 502);
    const { messages } = await response.json();
    if (!Array.isArray(messages?.records) || Number(messages.currentPage) !== page || !Number.isSafeInteger(messages.pages)) {
      return reply({ error: "provider_pagination_unavailable" }, 502);
    }
    if (messages.records.some((record: any) => record.key?.remoteJid !== group)) {
      return reply({ error: "provider_returned_other_conversations" }, 502);
    }
    const accepted = new Map<string, NonNullable<ReturnType<typeof incomingMessage>>["row"]>();
    for (const record of messages.records) {
      if (!/^[A-Za-z0-9_-]{1,256}$/.test(record.key?.id ?? "") || !Number.isFinite(Number(record.messageTimestamp)) ||
          Number(record.messageTimestamp) <= 0) continue;
      const incoming = incomingMessage({ event: "messages.upsert", instance: PANEL_WHATSAPP_INSTANCE, data: record });
      if (incoming) accepted.set(incoming.providerId, incoming.row);
    }
    const ids = [...accepted.keys()];
    if (!ids.length) return reply({ page, pages: messages.pages, total: messages.total, inserted: 0, records: messages.records.length, ignored: messages.records.length, duplicates: 0 });
    const previous = await db.from("whatsapp_conversas")
      .select("provider_id:dados_extras->data->key->>id").eq("group_id", group)
      .in("dados_extras->data->key->>id", ids);
    if (previous.error) return reply({ error: "deduplication_lookup_failed" }, 503);
    const known = new Set(previous.data.map(row => row.provider_id));
    const rows = await Promise.all([...accepted].filter(([id]) => !known.has(id))
      .map(async ([id, row]) => ({ id: await eventRowId(PANEL_WHATSAPP_INSTANCE, group, id), ...row })));
    let inserted = 0;
    if (rows.length) {
      const result = await db.from("whatsapp_conversas").upsert(rows, { onConflict: "id", ignoreDuplicates: true }).select("id");
      if (result.error) return reply({ error: "message_persistence_failed" }, 503);
      inserted = result.data.length;
    }
    return reply({ page, pages: messages.pages, total: messages.total, inserted, records: messages.records.length,
      ignored: messages.records.length - ids.length, duplicates: ids.length - inserted });
  } catch {
    return reply({ error: "history_import_failed" }, 503);
  }
});
