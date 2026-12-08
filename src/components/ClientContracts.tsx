import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileSignature, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Contract = { id: string; title: string; document_status: string; signed_count: number; signer_count: number; checked_at: string };
const labels: Record<string, string> = { pending: "Aguardando assinaturas", signed: "Assinado", refused: "Recusado", cancelled: "Cancelado", unknown: "Status indisponível" };
async function request<T>(body: object) {
  const { data, error } = await supabase.functions.invoke<T>("zapsign-contracts", { body });
  if (error || !data) {
    const detail = await error?.context?.json().catch(() => null);
    throw new Error(detail?.error || "Não foi possível consultar a ZapSign.");
  }
  return data;
}
export function useSignedClients(isMaster: boolean) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["signed-clients", user?.id], queryFn: () => request<{ signedClients: string[] }>({ action: "summary" }),
    enabled: isMaster && !!user, staleTime: 60000, retry: false });
}

export function ClientContracts({ clientId }: { clientId: string }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const key = ["client-contracts", user?.id, clientId];
  const list = useQuery({ queryKey: key, queryFn: () => request<{ contracts: Contract[]; configured: boolean }>({ action: "list", clientId }), retry: false });
  const [token, setToken] = useState("");
  const [preview, setPreview] = useState<Contract | null>(null);
  const actions = useMutation({
    mutationFn: (params: { action: "inspect" | "link" | "refresh"; contractId?: string }) =>
      request<{ preview?: Contract }>({ ...params, clientId, document: token, confirmed: !!preview, expectedTitle: preview?.title }),
    onSuccess: (result, params) => {
      if (params.action === "inspect") setPreview(result.preview ?? null);
      else {
        void cache.invalidateQueries({ queryKey: key });
        void cache.invalidateQueries({ queryKey: ["signed-clients", user?.id] });
        if (params.action === "link") { setToken(""); setPreview(null); }
      }
    },
  });
  return <section className="mt-5 rounded-xl border bg-card p-5 space-y-4">
    <h3 className="flex gap-2 items-center font-semibold"><FileSignature size={19} className="text-primary" /> Contratos ZapSign</h3>
    {list.isPending && <p role="status">Consultando vínculos…</p>}
    {list.error && <p role="alert" className="text-destructive">{list.error.message}</p>}
    {list.data && !list.data.configured && <p className="text-sm text-muted-foreground">A integração aguarda o segredo ZAPSIGN_API_TOKEN no Supabase da New Vox.</p>}
    {list.data?.contracts.length === 0 && <p className="text-sm text-muted-foreground">Nenhum contrato ZapSign vinculado.</p>}
    {list.data?.contracts.map(contract => <div key={contract.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
      <div className="min-w-0"><p className="font-medium break-words">{contract.title}</p>
        <p className="text-xs text-muted-foreground">Consultado em {new Date(contract.checked_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p></div>
      <div className="flex items-center gap-2"><Badge variant={contract.document_status === "signed" ? "default" : "outline"}>{labels[contract.document_status]}</Badge>
        <Button type="button" size="sm" variant="outline" disabled={actions.isPending || !list.data.configured}
          onClick={() => actions.mutate({ action: "refresh", contractId: contract.id })}><RefreshCw /> Atualizar</Button></div>
    </div>)}
    {list.data?.configured && <div className="space-y-2"><label htmlFor="zapsign-token" className="text-sm">Doc Token do contrato</label>
      <div className="flex flex-wrap gap-2"><Input id="zapsign-token" className="flex-1 min-w-48" value={token} disabled={actions.isPending} onChange={event => { setToken(event.target.value); setPreview(null); actions.reset(); }} />
        <Button type="button" variant="outline" disabled={!token.trim() || actions.isPending} onClick={() => actions.mutate({ action: "inspect" })}>Conferir documento</Button></div>
      {preview && <div className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{preview.title} · {labels[preview.document_status]}</p>
        <Button disabled={actions.isPending} onClick={() => actions.mutate({ action: "link" })}>Confirmar vínculo</Button></div>}
    </div>}
    {actions.isPending && <p role="status" className="text-sm">Consultando a ZapSign…</p>}
    {actions.error && <p role="alert" className="text-sm text-destructive">{actions.error.message}</p>}
  </section>;
}
