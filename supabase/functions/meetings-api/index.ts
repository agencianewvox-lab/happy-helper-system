import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";
import { authCors, authFailure, requireStaff } from "../_shared/staff-auth.ts";
import { uuid } from "../_shared/meeting-model.ts";

const headers = { ...authCors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método inválido." }, 405);
  if (req.headers.get("authorization")?.startsWith("Bearer nvm.") || req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    return reply({ error: "A extensão de reuniões foi encerrada." }, 410);
  }
  try {
    const { user, profile } = await requireStaff(req);
    if (!profile.is_master) return reply({ error: "Arquivo exclusivo do Master." }, 403);
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: "Solicitação muito grande." }, 413);
    const body = JSON.parse(raw);
    if (body.action !== "bootstrap" && body.action !== "detail") return reply({ error: "O histórico de reuniões está disponível para consulta." }, 410);
    const claims = JSON.parse(atob(req.headers.get("authorization")!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const payload = body.action === "detail" ? { meetingId: uuid(body.payload?.meetingId) } : { trash: body.payload?.trash === true };
    const { data, error } = await service.rpc("meeting_command_v2", {
      p_action: body.action, p_payload: payload, p_user: user.id, p_session: uuid(claims.session_id),
    });
    if (error) return reply({ error: "Não foi possível consultar o registro de reunião." }, 400);
    if (body.action === "bootstrap") return reply({ meetings: data.meetings ?? [] });
    return reply(data);
  } catch (error) {
    if (error instanceof Response) return authFailure(error);
    return reply({ error: "Não foi possível consultar o arquivo de reuniões." }, 400);
  }
});
