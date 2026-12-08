import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";
import { requireStaff, authCors, authFailure } from "../_shared/staff-auth.ts";
import type { SocialPost } from "../_shared/social-model.ts";

const headers = { ...authCors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Cache-Control": "private, no-store" };
const reply = (value: unknown, status = 200) => Response.json(value, { status, headers });
const read = <T>(result: { data: T; error: unknown }) => {
  if (result.error) throw new Error("archive_read_failed");
  return result.data;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Método inválido." }, 405);
  try {
    const { profile } = await requireStaff(req);
    if (!profile.is_master) return reply({ error: "Arquivo exclusivo do Master." }, 403);
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: "Solicitação muito grande." }, 413);
    const body = JSON.parse(raw);
    const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    if (body.action === "bootstrap") {
      const [posts, clients] = await Promise.all([
        service.from("social_posts").select("id,client_id,title,status,caption").order("updated_at", { ascending: false }).limit(500),
        service.from("whatsapp_grupos").select("id,nome"),
      ]);
      return reply({ posts: read(posts), clients: read(clients) });
    }
    if (body.action !== "details") return reply({ error: "O arquivo editorial está disponível para consulta." }, 410);
    if (!/^[0-9a-f-]{36}$/i.test(body.postId ?? "") || !/^[0-9a-f-]{36}$/i.test(body.clientId ?? "")) return reply({ error: "Identificação inválida." }, 400);
    const post = read(await service.from("social_posts").select("assets").eq("id", body.postId).eq("client_id", body.clientId).maybeSingle()) as Pick<SocialPost, "assets"> | null;
    if (!post) return reply({ error: "Conteúdo não encontrado." }, 404);
    const [history, assets] = await Promise.all([
      service.from("social_history").select("id,status,created_at").eq("post_id", body.postId).order("created_at", { ascending: false }),
      Promise.all(post.assets.map(async (asset) => {
        const result = await service.storage.from("social-assets").createSignedUrl(asset.path, 600);
        return { path: asset.path, url: result.data?.signedUrl ?? null };
      })),
    ]);
    return reply({ history: read(history), assets });
  } catch (error) {
    if (error instanceof Response) return authFailure(error);
    return reply({ error: "Não foi possível consultar o arquivo editorial." }, 400);
  }
});
