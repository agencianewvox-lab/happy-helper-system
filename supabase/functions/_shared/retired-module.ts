import { authCors } from "./staff-auth.ts";

export function retiredModule(req: Request) {
  const headers = { ...authCors, "Cache-Control": "no-store" };
  if (req.method === "OPTIONS") return new Response(null, { headers });
  return Response.json({ error: "Este módulo foi encerrado. O histórico está disponível ao Master." }, { status: 410, headers });
}
