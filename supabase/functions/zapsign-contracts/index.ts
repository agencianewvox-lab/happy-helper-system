import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";
import { authCors, authFailure, requireStaff } from "../_shared/staff-auth.ts";

const fields = "id,title,document_status,signed_count,signer_count,checked_at";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = { ...authCors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
async function documentSnapshot(token: string) {
  const key = Deno.env.get("ZAPSIGN_API_TOKEN")?.trim();
  if (!key) throw reply({ error: "Cadastre ZAPSIGN_API_TOKEN nos segredos da New Vox." }, 503);
  const response = await fetch("https://api.zapsign.com.br/api/v1/docs/" + token + "/", {
    headers: { Authorization: "Bearer " + key }, redirect: "error", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw reply({ error: "A ZapSign não confirmou o documento. Confira o Doc Token e a conexão." }, response.status === 404 ? 404 : 502);
  const result = await response.json();
  if (String(result.token).toLowerCase() !== token || result.sandbox === true || typeof result.name !== "string") {
    throw reply({ error: "Use o documento principal do ambiente de produção." }, 422);
  }
  const signers = Array.isArray(result.signers) ? result.signers : [];
  return {
    title: result.name.trim().slice(0, 240),
    document_status: ["pending", "signed", "refused", "cancelled"].includes(result.status) ? result.status : "unknown",
    signed_count: signers.filter((s: { status: string }) => s.status === "signed").length,
    signer_count: signers.length, checked_at: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método inválido." }, 405);
  try {
    const { user, profile } = await requireStaff(req);
    if (!profile.is_master) return reply({ error: "Contratos são exclusivos do Master." }, 403);
    const raw = await req.text();
    if (raw.length > 4000) return reply({ error: "Solicitação inválida." }, 400);
    const input = JSON.parse(raw);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    if (input.action === "summary") {
      const { data, error } = await db.from("newvox_contracts").select("client_id").eq("document_status", "signed");
      if (error) throw error;
      return reply({ signedClients: [...new Set(data.map(row => row.client_id))] });
    }
    if (!uuid.test(String(input.clientId ?? ""))) return reply({ error: "Cliente inválido." }, 400);
    const client = await db.from("whatsapp_grupos").select("id").eq("id", input.clientId).is("archived_at", null).maybeSingle();
    if (client.error || !client.data) return reply({ error: "Cliente ativo não encontrado." }, 404);
    if (input.action === "list") {
      const { data, error } = await db.from("newvox_contracts").select(fields).eq("client_id", input.clientId).order("added_at", { ascending: false });
      if (error) throw error;
      return reply({ contracts: data, configured: !!Deno.env.get("ZAPSIGN_API_TOKEN")?.trim() });
    }
    if (input.action === "inspect" || input.action === "link") {
      const token = String(input.document ?? "").trim().toLowerCase();
      if (!uuid.test(token)) return reply({ error: "Informe o Doc Token do documento principal." }, 400);
      const existing = await db.from("newvox_contracts").select("id,client_id").eq("document_token", token).maybeSingle();
      if (existing.error) throw existing.error;
      if (existing.data && existing.data.client_id !== input.clientId) return reply({ error: "Este documento já tem vínculo com outro cliente." }, 409);
      const snapshot = await documentSnapshot(token);
      if (input.action === "inspect") return reply({ preview: snapshot });
      if (input.confirmed !== true || input.expectedTitle !== snapshot.title) return reply({ error: "Confira o documento antes de vincular." }, 409);
      const saved = existing.data
        ? await db.from("newvox_contracts").update(snapshot).eq("id", existing.data.id).eq("client_id", input.clientId)
        : await db.from("newvox_contracts").insert({ ...snapshot, client_id: input.clientId, document_token: token, added_by: user.id });
      if (saved.error?.code === "23505") return reply({ error: "O documento foi vinculado em outra sessão. Atualize a ficha." }, 409);
      if (saved.error) throw saved.error;
      return reply({ ok: true });
    }
    if (input.action === "refresh" && uuid.test(String(input.contractId ?? ""))) {
      const existing = await db.from("newvox_contracts").select("document_token").eq("id", input.contractId).eq("client_id", input.clientId).maybeSingle();
      if (existing.error || !existing.data) return reply({ error: "Vínculo não encontrado neste cliente." }, 404);
      const snapshot = await documentSnapshot(existing.data.document_token);
      const saved = await db.from("newvox_contracts").update(snapshot).eq("id", input.contractId).eq("client_id", input.clientId);
      if (saved.error) throw saved.error;
      return reply({ ok: true });
    }
    return reply({ error: "Ação inválida." }, 400);
  } catch (error) {
    if (error instanceof Response) return authFailure(error);
    return reply({ error: "Não foi possível consultar ou salvar o vínculo ZapSign." }, 503);
  }
});
