import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";
import { authCors, authFailure, requireStaff } from "../_shared/staff-auth.ts";

const headers = { ...authCors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método inválido." }, 405);
  try {
    const { user, profile } = await requireStaff(req);
    if (!profile.is_master) return reply({ error: "Área exclusiva do Master." }, 403);
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: "Solicitação inválida." }, 400);
    const input = JSON.parse(raw);
    if (input?.action !== "list" && (input?.action !== "toggle" || typeof input.key !== "string" || typeof input.enabled !== "boolean")) {
      return reply({ error: "Ação inválida." }, 400);
    }
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data, error } = await db.rpc("newvox_automation_controls", {
      actor_id: user.id, automation: input.action === "toggle" ? input.key : null,
      enable_automation: input.action === "toggle" ? input.enabled : null,
    });
    if (error) return reply({ error: "A automação não pôde ser consultada ou atualizada." }, 409);
    return reply(data);
  } catch (error) {
    if (error instanceof Response) return authFailure(error);
    return reply({ error: "Não foi possível acessar as automações." }, 503);
  }
});
