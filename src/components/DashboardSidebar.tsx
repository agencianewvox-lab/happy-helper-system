import { Archive, BarChart3, Megaphone, ListTodo, CalendarDays, Heart, LogOut, AlertCircle, ClipboardCheck, Shield, Settings, Home, Smartphone, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import newvoxLogo from "@/assets/newvox-logo.jpg";
import { cn } from "@/lib/utils";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";
import { ThemePreference } from "@/components/ThemePreference";
import { useProfile } from "@/hooks/useProfile";
import { Workflow } from "lucide-react";

const sections = [
  { label: "Visão geral", items: [
    { title: "Início", url: "/", icon: Home },
    { title: "Performance", url: "/performance", icon: BarChart3 },
    { title: "Anúncios", url: "/anuncios", icon: Megaphone },
    { title: "Relatórios", url: "/relatorios", icon: ClipboardCheck },
  ] },
  { label: "Operação", items: [
    { title: "Tarefas", url: "/tarefas", icon: ListTodo, badge: "tarefas" },
    { title: "Agenda", url: "/agenda", icon: CalendarDays, badge: "agenda" },
    { title: "Pendências", url: "/pendencias", icon: AlertCircle, badge: "pendencias" },
    { title: "Saúde da carteira", url: "/nps", icon: Heart },
    { title: "NPS Real", url: "/nps-real", icon: ClipboardCheck },
  ] },
  { label: "Administração", items: [
    { title: "WhatsApp central", url: "/master/whatsapp", icon: Smartphone, master: true },
    { title: "Acesso Master", url: "/admin", icon: Shield, master: true },
    { title: "Equipe e acessos", url: "/configuracoes?aba=equipe", icon: Shield, master: true },
    { title: "Automações", url: "/configuracoes?aba=automacoes", icon: Workflow, master: true },
    { title: "Configurações", url: "/configuracoes", icon: Settings, master: true },
    { title: "Arquivo histórico", url: "/master/historico", icon: Archive, master: true },
    { title: "Minha conta", url: "/configuracoes/minha-conta", icon: UserRound },
  ] },
] as const;

export function DashboardSidebar({ isAdmin, isMaster = false, onSignOut }: { isAdmin: boolean; isMaster?: boolean; onSignOut: () => void }) {
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname, search } = useLocation();
  const badges = useSidebarBadges();
  const { profile } = useProfile();

  return (
    <Sidebar collapsible="icon" className="workspace-sidebar">
      <SidebarContent className="workspace-navigation">
        <Link to="/" onClick={() => setOpenMobile(false)} className="workspace-brand" aria-label="New Vox, Início">
          <img src={newvoxLogo} alt="" width={36} height={36} />
          {!collapsed && <span>New Vox<small>Painel de controle</small></span>}
        </Link>
        {isAdmin && !collapsed && <span className="workspace-role"><Shield size={13} />{isMaster ? "Acesso Master" : "ADM · carteira completa"}</span>}
        {sections.map(({ label, items }) => {
          const visible = items.filter(item => profile?.role === "social_media" ? item.url === "/configuracoes/minha-conta" : !("master" in item) || isMaster);
          if (!visible.length) return null;
          return <SidebarGroup key={label}>
            <SidebarGroupLabel className={cn(collapsed && "sr-only")}>{label}</SidebarGroupLabel>
            <SidebarGroupContent><SidebarMenu>
              {visible.map(item => {
                const tab = new URLSearchParams(search).get("aba");
                const active = item.url.includes("?aba=")
                  ? pathname === "/configuracoes" && item.url.endsWith("?aba=" + tab)
                  : pathname === item.url && !(item.url === "/configuracoes" && (tab === "equipe" || tab === "automacoes"));
                const count = "badge" in item ? badges[item.badge] : 0;
                return <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                    <Link to={item.url} aria-current={active ? "page" : undefined} aria-label={count ? item.title + ", " + count + " pendentes" : item.title} onClick={() => setOpenMobile(false)}>
                      <item.icon size={17} aria-hidden="true" /><span>{item.title}</span>
                      {!collapsed && count > 0 && <span className="workspace-nav-count">{count > 99 ? "99+" : count}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>;
              })}
            </SidebarMenu></SidebarGroupContent>
          </SidebarGroup>;
        })}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent className="workspace-sidebar-footer">
            <ThemePreference toggleOnly={collapsed} />
            <SidebarMenu><SidebarMenuItem><SidebarMenuButton onClick={onSignOut} tooltip="Sair"><LogOut size={17} /><span>Sair</span></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
