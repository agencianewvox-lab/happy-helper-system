import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, BellRing, Bot, CalendarClock, Heart, MessageCircle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const entries = [
  { key: "panel-report-scheduler", title: "Relatórios agendados", description: "Processa agendas revisadas no WhatsApp de cada gestor.", frequency: "A cada minuto", icon: CalendarClock },
  { key: "panel-audio-onboarding", title: "Áudios e onboarding", description: "Processa áudios dos grupos e avisos de novos formulários na fila.", frequency: "A cada minuto · fila compartilhada", icon: MessageCircle },
  { key: "executive-briefing-7am", title: "Briefing executivo", description: "Gera o resumo executivo da operação.", frequency: "Dias úteis, às 7h", icon: BellRing },
  { key: "daily-feedback-18h-brt", title: "Feedback diário", description: "Consolida o acompanhamento da equipe.", frequency: "Dias úteis, às 18h", icon: Activity },
  { key: "calculate-nps-predictions-6h", title: "Índice estimado legado", description: "Atualiza o índice histórico usado na Performance. As pesquisas de NPS têm fluxo próprio.", frequency: "A cada 6 horas", icon: Heart },
  { key: "pending-context", title: "Pendências com contexto", description: "Abre itens quando a conversa confirma o pedido, o responsável e que a ação segue em aberto.", frequency: "Durante a análise dos grupos", icon: Bot },
] as const;
type Entry = typeof entries[number];
type AutomationStatus = { jobs: { key: string; active: boolean; lastStarted: string | null; lastStatus: string | null }[]; pendingActive: boolean };
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
async function request(body: object) {
  const { data, error } = await supabase.functions.invoke<AutomationStatus>("operations-control", { body });
  if (error || !data) throw new Error("Não foi possível confirmar o estado da automação. Atualize a página e tente novamente.");
  return data;
}

export function AutomationManager() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const key = ["newvox-automations", user?.id];
  const query = useQuery({ queryKey: key, queryFn: () => request({ action: "list" }), enabled: !!user, retry: false });
  const [pending, select] = useState<{ entry: Entry; enabled: boolean } | null>(null);
  const change = useMutation({
    mutationFn: (value: NonNullable<typeof pending>) => request({ action: "toggle", key: value.entry.key, enabled: value.enabled }),
    onSuccess: data => { cache.setQueryData(key, data); select(null); },
  });
  return <section className="space-y-5" aria-labelledby="automations-title">
    <header className="workspace-section-header workspace-page-heading flex flex-wrap items-center justify-between gap-4">
      <div><h2 id="automations-title">Automações</h2><p>Visualize o que está ativo e controle as rotinas do Painel. Horários de Brasília.</p></div>
      <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw /> Atualizar estados</Button>
    </header>
    {query.isPending && <p role="status">Carregando automações…</p>}
    {query.error && <p role="alert" className="text-destructive">{query.error.message}</p>}
    {query.data && <div className="grid gap-4 md:grid-cols-2">
      {entries.map(entry => {
        const job = query.data.jobs.find(item => item.key === entry.key);
        const active = entry.key === "pending-context" ? query.data.pendingActive : job?.active;
        return <article key={entry.key} className="nv-surface rounded-xl border bg-card p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><entry.icon className="text-primary shrink-0" size={19} /><h3 className="font-semibold">{entry.title}</h3></div>
            <Badge variant={active ? "default" : "outline"}>{active === undefined ? "Indisponível" : active ? "Ativa" : "Pausada"}</Badge></div>
          <p className="text-sm text-muted-foreground">{entry.description}</p>
          <div className="flex flex-wrap items-end justify-between gap-3 mt-auto"><div className="text-xs text-muted-foreground"><p>{entry.frequency}</p>
            {job?.lastStarted && <p className="mt-1">Último ciclo: {date.format(new Date(job.lastStarted))} · {job.lastStatus === "failed" ? "falhou" : job.lastStatus === "succeeded" ? "executado" : "em andamento"}</p>}</div>
            <Button variant="outline" size="sm" disabled={active === undefined || change.isPending}
              aria-label={(active ? "Pausar " : "Ativar ") + entry.title} onClick={() => { change.reset(); select({ entry, enabled: !active }); }}>{active ? "Pausar" : "Ativar"}</Button></div>
        </article>;
      })}
    </div>}
    <AlertDialog open={!!pending} onOpenChange={open => { if (!open && !change.isPending) select(null); }}>
      <AlertDialogContent><AlertDialogHeader>
        <AlertDialogTitle>{pending?.enabled ? "Ativar" : "Pausar"} {pending?.entry.title.toLowerCase()}?</AlertDialogTitle>
        <AlertDialogDescription>Essa alteração vale para a operação do painel. {pending?.entry.key === "pending-context" && pending.enabled ? "Só pedidos recebidos a partir da ativação poderão abrir pendências automaticamente." : "O histórico é preservado."}</AlertDialogDescription>
      </AlertDialogHeader>
      {change.error && <p role="alert" className="text-sm text-destructive">{change.error.message}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={change.isPending}>Cancelar</AlertDialogCancel>
        <AlertDialogAction disabled={change.isPending} onClick={event => { event.preventDefault(); if (pending) change.mutate(pending); }}>{change.isPending ? "Salvando…" : "Confirmar"}</AlertDialogAction>
      </AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </section>;
}
