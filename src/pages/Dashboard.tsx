import { useState, useMemo, useEffect } from "react";
import { usePendingAlert, useHighRiskAlert } from "@/hooks/usePendingAlert";
import { cn } from "@/lib/utils";
import { useClientData } from "@/hooks/useClientData";
import { ClientCard } from "@/components/ClientCard";
import { ClientDetailModal } from "@/components/ClientDetailModal";
import { DashboardFilters } from "@/components/DashboardFilters";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { TVModeButton, TVModeOverlay } from "@/components/TVMode";
import { Grupo } from "@/types/client";
import { Badge } from "@/components/ui/badge";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Activity, Users, MessageSquare, AlertTriangle, TrendingUp, Timer, AlertCircle, Moon, Flame, ShieldAlert, Filter, Search, ChevronDown, ArrowUpRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";

import { AddClientDialog } from "@/components/AddClientDialog";
import { BirthdayAlerts } from "@/components/BirthdayAlerts";
import { calculateSlaStatus } from "@/lib/clientMonitoring";
import { ArchivedClients } from "@/components/ArchivedClients";
import { WorkspaceLoading } from "@/components/WorkspaceLoading";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { managerDirectory } from "@/lib/manager-directory";
import { useSignedClients } from "@/components/ClientContracts";

const primaryMetrics = new Set(["total", "ativos", "sla", "pendencias"]);
const searchable = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default function Dashboard() {
  const navigate = useNavigate();
  const { grupos, allGrupos, categorias, lastUpdate, categoriaFilter, setCategoriaFilter, loading: clientsLoading, messagesLoading, hasMessageStats, error: clientsError } = useClientData();
  const { signOut } = useAuth();
  const { isAdmin, isMaster, loading: profileLoading, profile } = useProfile();
  const signedClients = useSignedClients(isMaster);
  const signedIds = useMemo(() => new Set(signedClients.data?.signedClients || []), [signedClients.data]);
  const [selectedGrupo, setSelectedGrupo] = useState<Grupo | null>(null);
  const [tvMode, setTvMode] = useState(false);
  const [metricFilter, setMetricFilter] = useState<string | null>(null);
  const [gestorFilterOverride, setGestorFilterOverride] = useState<string | null>(null);
  const [slaTick, setSlaTick] = useState(0);
  const [clientSearch, setClientSearch] = useState("");
  const [showMetrics, setShowMetrics] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setSlaTick((value) => value + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  const getGroupSlaStatus = (grupo: Grupo) => calculateSlaStatus(grupo.actionable_waiting_since);

  const roster = useQuery({
    queryKey: ["dashboard-manager-roster", profile?.user_id],
    staleTime: 15_000,
    refetchOnMount: true,
    enabled: !profileLoading && isAdmin,
    queryFn: async () => {
      const result = await supabase.from("profiles").select("user_id,full_name,disabled_at");
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const inactiveManagers = useMemo(() => new Set((roster.data || []).filter(person => person.disabled_at).map(person => person.user_id)), [roster.data]);
  const directory = useMemo(() => managerDirectory(allGrupos, roster.data || []), [allGrupos, roster.data]);
  const availableGestors = directory.options;
  const selectedGestorLabel = availableGestors.find(g => g.value === gestorFilterOverride)?.label;

  const roleGrupos = useMemo(() => {
    if (profileLoading) return [];
    let base = grupos; // Server RLS scopes the portfolio by user ID.
    if (isAdmin && gestorFilterOverride) {
      base = base.filter(g => directory.keyFor(g) === gestorFilterOverride);
    }
    return base;
  }, [grupos, isAdmin, gestorFilterOverride, profileLoading, directory]);

  const roleAllGrupos = useMemo(() => {
    if (profileLoading) return [];
    let base = allGrupos;
    if (isAdmin && gestorFilterOverride) {
      base = base.filter(g => directory.keyFor(g) === gestorFilterOverride);
    }
    return base;
  }, [allGrupos, isAdmin, gestorFilterOverride, profileLoading, directory]);

  // Sound alert for pending demands
  const pendingCount = useMemo(
    () => roleAllGrupos.filter((g) => g.analytics?.has_pending_demands).length,
    [roleAllGrupos]
  );
  const highRiskCount = useMemo(
    () => roleAllGrupos.filter((g) => g.analytics && g.analytics.churn_risk >= 60).length,
    [roleAllGrupos]
  );
  usePendingAlert(pendingCount);
  useHighRiskAlert(highRiskCount);

  const stats = useMemo(() => {
    const total = roleAllGrupos.length;
    const totalMsgsHoje = roleAllGrupos.reduce((sum, g) => sum + (g.mensagens_hoje || 0), 0);
    const now24 = Date.now() - 24 * 60 * 60 * 1000;
    const comMsgs = roleAllGrupos.filter((g) => g.ultimo_horario && new Date(g.ultimo_horario).getTime() > now24).length;
    const highRisk = roleAllGrupos.filter((g) => g.analytics && g.analytics.churn_risk >= 60).length;
    const avgFrtAll = roleAllGrupos.filter((g) => g.analytics?.avg_frt_minutes != null);
    const avgFrt = avgFrtAll.length > 0
      ? Math.round(avgFrtAll.reduce((s, g) => s + (g.analytics!.avg_frt_minutes || 0), 0) / avgFrtAll.length)
      : null;
    const positiveSent = roleAllGrupos.filter((g) => g.analytics?.sentiment === "positivo").length;
    const slaViolations = roleAllGrupos.filter((g) => getGroupSlaStatus(g).violated).length;
    const priorityCount = roleAllGrupos.filter((g) => g.analytics?.priority_level === "maxima").length;
    const now = Date.now();
    const h24 = 24 * 60 * 60 * 1000;
    const inativos = roleAllGrupos.filter((g) => {
      if (!g.ultimo_horario) return true;
      return now - new Date(g.ultimo_horario).getTime() > h24;
    }).length;
    const h48 = 48 * 60 * 60 * 1000;
    const dengue = roleAllGrupos.filter((g) => {
      if (!g.ultimo_horario) return true;
      return now - new Date(g.ultimo_horario).getTime() > h48;
    }).length;

    // Pending breakdown by priority/confidence
    let pendUrgentes = 0;
    let pendNormais = 0;
    let pendPossiveis = 0;
    for (const g of roleAllGrupos) {
      const details = g.analytics?.pending_demand_details || [];
      for (const d of details) {
        if (d.category === "possivel" || d.confidence === "media") {
          pendPossiveis++;
        } else if (d.priority === "urgente") {
          pendUrgentes++;
        } else {
          pendNormais++;
        }
      }
    }
    const pendencias = roleAllGrupos.filter((g) => g.analytics?.has_pending_demands).length;

    return { total, totalMsgsHoje, comMsgs, highRisk, avgFrt, positiveSent, pendencias, pendUrgentes, pendNormais, pendPossiveis, inativos, dengue, slaViolations, priorityCount };
  }, [roleAllGrupos, slaTick]);

  // Filter groups by clicked metric
  const metricFilteredGrupos = useMemo(() => {
    // Hide groups with 0 messages by default
    let result = roleGrupos;
    if (metricFilter) {
      switch (metricFilter) {
        case "total": result = roleGrupos; break;
        case "totalMsgs": result = roleGrupos.filter(g => g.total_mensagens > 0); break;
        case "ativos": result = roleGrupos.filter(g => g.ultimo_horario && Date.now() - new Date(g.ultimo_horario).getTime() < 24 * 60 * 60 * 1000); break;
        case "highRisk": result = roleGrupos.filter(g => g.analytics && g.analytics.churn_risk >= 60); break;
        case "pendencias": result = roleGrupos.filter(g => g.analytics?.has_pending_demands); break;
        case "frt": result = roleGrupos.filter(g => g.analytics?.avg_frt_minutes != null); break;
        case "positive": result = roleGrupos.filter(g => g.analytics?.sentiment === "positivo"); break;
        case "inativos": result = roleGrupos.filter(g => {
          if (!g.ultimo_horario) return true;
          return Date.now() - new Date(g.ultimo_horario).getTime() > 24 * 60 * 60 * 1000;
        }); break;
        case "dengue": result = roleGrupos.filter(g => {
          if (!g.ultimo_horario) return true;
          return Date.now() - new Date(g.ultimo_horario).getTime() > 48 * 60 * 60 * 1000;
        }); break;
        case "sla": result = roleGrupos.filter(g => getGroupSlaStatus(g).violated); break;
        case "priority": result = roleGrupos.filter(g => g.analytics?.priority_level === "maxima"); break;
        default: break;
      }
    }
    const term = searchable(clientSearch);
    if (term) result = result.filter(group => searchable(group.nome).includes(term));
    // Sort: Priority máxima first, then SLA violated, then rest
    return [...result].sort((a, b) => {
      const aSla = getGroupSlaStatus(a);
      const bSla = getGroupSlaStatus(b);
      const aPM = a.analytics?.priority_level === "maxima" ? 1 : 0;
      const bPM = b.analytics?.priority_level === "maxima" ? 1 : 0;
      if (aPM !== bPM) return bPM - aPM;
      if (aSla.violated && !bSla.violated) return -1;
      if (!aSla.violated && bSla.violated) return 1;
      if (aSla.violated && bSla.violated) return bSla.delayMinutes - aSla.delayMinutes;
      return 0;
    });
  }, [roleGrupos, metricFilter, slaTick, clientSearch]);

  const metricLabels: Record<string, string> = {
    total: "Total Grupos",
    totalMsgs: "Com Mensagens",
    ativos: "Grupos Ativos",
    highRisk: "Risco Alto",
    pendencias: "Pendências",
    frt: "Com FRT",
    positive: "Sentimento Positivo",
    inativos: "Grupos Inativos",
    dengue: "Sem interação há 48h",
    sla: "SLA Violado",
    priority: "Prioridade Máxima",
  };

  if (profileLoading) {
    return <WorkspaceLoading />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar isAdmin={isAdmin} isMaster={isMaster} onSignOut={signOut} />
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Header */}
          <header className="workspace-topbar sticky top-0 z-40">
            <div className="max-w-[1600px] mx-auto px-6 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center min-w-0 gap-3">
                  <SidebarTrigger className="text-muted-foreground" />
                  <div>
                    <p className="text-sm font-semibold">Início</p>
                    <p className="text-xs text-muted-foreground">
                      Última atualização: {lastUpdate.toLocaleTimeString("pt-BR")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <TVModeButton onClick={() => setTvMode(true)} />
                  {isMaster && <ArchivedClients />}
                  <AddClientDialog />
                  
                </div>
              </div>
            </div>
          </header>

          <main className="max-w-[1600px] mx-auto px-4 sm:px-8 py-6 space-y-6 w-full">
            <section className="portfolio-hero">
              <div className="portfolio-hero-content">
                <p className="portfolio-kicker"><span /> Visão da carteira</p>
                <h1>Operação de clientes</h1>
                <p>Olá, {profile?.full_name?.trim().split(/\s+/)[0] || "time"}. Acompanhe a atividade dos grupos e os clientes que precisam de atenção.</p>
                <a href="#carteira" className="portfolio-jump">Ver carteira <ArrowUpRight size={16} /></a>
              </div>
              <div className="portfolio-snapshot"><Users size={22} aria-hidden="true" /><strong>{clientsLoading && !roleAllGrupos.length ? "—" : stats.total}</strong><span>Grupos na visão atual</span></div>
            </section>
        <section aria-label="Indicadores da carteira" className="space-y-3">
        <div id="portfolio-metrics" className="portfolio-metrics">
          {[
            { key: "total", label: "Total Grupos", desc: "Todos os grupos cadastrados", value: stats.total, icon: Users, color: "text-primary" },
            { key: "totalMsgs", label: "Mensagens Hoje", desc: "Total de mensagens do dia", value: stats.totalMsgsHoje, icon: MessageSquare, color: "text-emerald-500" },
            { key: "ativos", label: "Grupos Ativos", desc: "Com atividade nas últimas 24h", value: stats.comMsgs, icon: Activity, color: "text-amber-500" },
            { key: "highRisk", label: "Risco Alto", desc: "Risco de churn ≥ 60%", value: stats.highRisk, icon: AlertTriangle, color: "text-red-500" },
            { key: "pendencias", label: "Pendências", desc: `${stats.pendUrgentes} urgentes / ${stats.pendNormais} normais / ${stats.pendPossiveis} possíveis`, value: stats.pendencias, icon: AlertCircle, color: "text-orange-500" },
            { key: "frt", label: "FRT Médio", desc: "Tempo médio de 1ª resposta", value: stats.avgFrt != null ? `${stats.avgFrt}min` : "—", icon: Timer, color: "text-blue-500" },
            { key: "positive", label: "Sentimento +", desc: "Grupos com sentimento positivo", value: stats.positiveSent, icon: TrendingUp, color: "text-emerald-500" },
            { key: "inativos", label: "Grupos Inativos", desc: "Sem atividade há mais de 24h", value: stats.inativos, icon: Moon, color: "text-zinc-400" },
            { key: "dengue", label: "Sem interação há 48h", desc: "Conferir rotina e contexto do cliente", value: stats.dengue, icon: Flame, color: "text-red-600" },
            { key: "sla", label: "SLA Violado", desc: "Equipe sem responder há +30min", value: stats.slaViolations, icon: AlertCircle, color: "text-red-500" },
            { key: "priority", label: "Prioridade Máxima", desc: "Clientes em estado crítico combinado", value: stats.priorityCount, icon: ShieldAlert, color: "text-red-600" },
          ].sort((a, b) => Number(primaryMetrics.has(b.key)) - Number(primaryMetrics.has(a.key)))
            .filter(item => showMetrics || primaryMetrics.has(item.key) || item.key === metricFilter)
            .map(({ key, label, desc, value, icon: Icon, color }) => (
            <button
              key={key}
              onClick={() => {
                if (key === "pendencias") {
                  navigate("/pendencias");
                } else {
                  setMetricFilter(metricFilter === key ? null : key);
                }
              }}
              className={cn("portfolio-metric", metricFilter === key && "portfolio-metric-selected")}
              aria-pressed={key === "pendencias" ? undefined : metricFilter === key}
              title={desc}
            >
              <span className="portfolio-metric-heading"><Icon size={17} className={color} aria-hidden="true" />{label}</span>
              <strong>{!hasMessageStats && key !== "total" ? "—" : value}</strong>
              <small>{desc}</small>
            </button>
          ))}
        </div>
        <button type="button" className="portfolio-more" aria-expanded={showMetrics} aria-controls="portfolio-metrics" onClick={() => setShowMetrics(value => !value)}>
          {showMetrics ? "Recolher indicadores" : "Ver todos os indicadores"} <ChevronDown size={15} className={cn(showMetrics && "rotate-180")} />
        </button>
        </section>

        {/* Filters + Birthday Alerts */}
        <section id="carteira" className="portfolio-toolbar">
          <div className="portfolio-toolbar-heading">
            <div><h2>Carteira de clientes</h2><p aria-live="polite">{messagesLoading ? "Atualizando mensagens…" : `${metricFilteredGrupos.length} grupo${metricFilteredGrupos.length !== 1 ? "s" : ""}`}</p></div>
            <label className="portfolio-search"><Search size={18} aria-hidden="true" /><input aria-label="Buscar cliente" placeholder="Buscar cliente" value={clientSearch} onChange={event => setClientSearch(event.target.value)} /></label>
          </div>
          <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <DashboardFilters
              categorias={categorias}
              activeFilter={categoriaFilter}
              onFilterChange={(f) => { setCategoriaFilter(f); setMetricFilter(null); }}
              onPriorityFilter={() => setMetricFilter(metricFilter === "priority" ? null : "priority")}
              isPriorityActive={metricFilter === "priority"}
            />
            {isAdmin && availableGestors.length > 0 && (
              <Select
                value={gestorFilterOverride || "all"}
                onValueChange={(v) => setGestorFilterOverride(v === "all" ? null : v)}
              >
                <SelectTrigger aria-label="Filtrar por gestor" className="w-[180px] h-8 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="Gestor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os gestores</SelectItem>
                  {availableGestors.map((g) => (
                    <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="flex items-center gap-2">
            {gestorFilterOverride && (
              <Badge variant="outline" className="text-xs cursor-pointer" onClick={() => setGestorFilterOverride(null)}>
                {selectedGestorLabel || "Gestor selecionado"} ✕
              </Badge>
            )}
            {metricFilter && (
              <Badge variant="outline" className="text-xs cursor-pointer" onClick={() => setMetricFilter(null)}>
                {metricLabels[metricFilter]} ✕
              </Badge>
            )}
          </div>
        </div>
        </section>

        {/* Birthday Alerts for Admins */}
        {isAdmin && <BirthdayAlerts />}

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {metricFilteredGrupos.map((g) => (
            <ClientCard key={g.id} grupo={g} onClick={setSelectedGrupo} isMaster={isMaster} messageStatsReady={hasMessageStats} contractSigned={signedIds.has(g.id)} managerNeedsReassignment={!!g.manager_user_id && inactiveManagers.has(g.manager_user_id)} />
          ))}
          {clientsLoading && metricFilteredGrupos.length === 0 && Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-48 rounded-2xl border border-border/40 bg-card/60 animate-pulse" aria-hidden="true" />
          ))}
          {!clientsLoading && metricFilteredGrupos.length === 0 && (
            <p className="col-span-full text-center text-muted-foreground py-12">
              {clientsError ? "Não foi possível carregar os clientes. Reabra o painel para tentar novamente." : clientSearch.trim() ? "Nenhum cliente corresponde à busca." : "Nenhum grupo encontrado."}
            </p>
          )}
        </div>
        </main>

        {/* Modal */}
        <ClientDetailModal
          grupo={selectedGrupo}
          open={!!selectedGrupo}
          onClose={() => setSelectedGrupo(null)}
        />

        {tvMode && (
          <TVModeOverlay
            grupos={roleAllGrupos}
            onSelectGrupo={setSelectedGrupo}
            onClose={() => setTvMode(false)}
            isMaster={isMaster}
            messageStatsReady={hasMessageStats}
          />
        )}

        </div>
      </div>
    </SidebarProvider>
  );
}
