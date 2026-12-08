import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Archive, Download, ExternalLink } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { WorkspaceLoading } from "@/components/WorkspaceLoading";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { MeetingTranscript } from "@/components/meetings/MeetingTranscript";
import { meetingDate, meetingsApi, meetingTranscriptText, type MeetingBootstrap, type MeetingDetail } from "@/lib/meetings";
import { socialApi, statusLabels, type SocialBootstrap, type SocialPost } from "@/lib/social";

function exportTranscript(meeting: MeetingDetail) {
  const url = URL.createObjectURL(new Blob([meetingTranscriptText(meeting)], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "transcricao-" + meeting.id + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function MeetingRecord({ id }: { id: string }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["archived-meeting", user?.id, id],
    queryFn: () => meetingsApi<MeetingDetail>("detail", { meetingId: id }),
    retry: false,
  });
  if (query.isPending) return <p role="status">Carregando transcrição…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  return <div className="space-y-3">
    {query.data.review_notes && <p className="whitespace-pre-wrap text-sm">{query.data.review_notes}</p>}
    <MeetingTranscript meeting={query.data} />
    <Button size="sm" variant="outline" onClick={() => exportTranscript(query.data)}><Download size={16} /> Baixar transcrição e revisão</Button>
  </div>;
}

function SocialRecord({ post }: { post: SocialPost }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["archived-editorial", user?.id, post.id],
    queryFn: () => socialApi<{ assets: { path: string; url: string | null }[]; history: { id: string; status: keyof typeof statusLabels; created_at: string }[] }>(
      { action: "details", clientId: post.client_id, postId: post.id }
    ),
    retry: false,
  });
  if (query.isPending) return <p role="status">Carregando conteúdo…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  return <div className="space-y-3 text-sm">
    {post.caption && <p className="whitespace-pre-wrap break-words">{post.caption}</p>}
    <ul className="space-y-2">
      {query.data.assets.map((asset, index) => <li key={asset.path}>
        {asset.url ? <a className="inline-flex items-center gap-2 text-primary underline" target="_blank" rel="noreferrer" href={asset.url}><ExternalLink size={14} /> Abrir arquivo {index + 1}</a> : "Arquivo indisponível"}
      </li>)}
      {query.data.history.map(event => <li key={event.id} className="text-muted-foreground">{meetingDate(event.created_at)} · {statusLabels[event.status] ?? event.status}</li>)}
    </ul>
  </div>;
}

export default function HistoricalArchive() {
  const { user, signOut } = useAuth();
  const { isMaster, isAdmin, loading } = useProfile();
  const [tab, setTab] = useState("meetings");
  const [selection, select] = useState<string | null>(null);
  const meetings = useQuery({
    queryKey: ["archive", "meetings", user?.id],
    enabled: isMaster && tab === "meetings",
    queryFn: async () => {
      const [regular, trash] = await Promise.all([
        meetingsApi<MeetingBootstrap>("bootstrap"),
        meetingsApi<MeetingBootstrap>("bootstrap", { trash: true }),
      ]);
      return [...new Map([...regular.meetings, ...trash.meetings].map(item => [item.id, item])).values()];
    },
    retry: false,
  });
  const editorial = useQuery({
    queryKey: ["archive", "editorial", user?.id],
    enabled: isMaster && tab === "editorial",
    queryFn: () => socialApi<SocialBootstrap>({ action: "bootstrap" }),
    retry: false,
  });
  if (loading) return <WorkspaceLoading />;
  if (!isMaster) return <Navigate to="/" replace />;
  return <SidebarProvider><div className="min-h-screen flex w-full">
    <DashboardSidebar isMaster={isMaster} isAdmin={isAdmin} onSignOut={signOut} />
    <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-[1500px] mx-auto">
      <SidebarTrigger />
      <header className="workspace-page-heading workspace-section-header my-6">
        <Archive aria-hidden="true" size={24} /><h1>Arquivo histórico</h1>
        <p>Consulte transcrições e conteúdos editoriais armazenados antes do encerramento dessas áreas.</p>
      </header>
      <Tabs value={tab} onValueChange={next => { setTab(next); select(null); }}>
        <TabsList className="max-w-full"><TabsTrigger value="meetings">Registros de reuniões</TabsTrigger><TabsTrigger value="editorial">Conteúdos editoriais</TabsTrigger></TabsList>
        <TabsContent value="meetings" className="space-y-3">
          {meetings.isPending && <p role="status">Carregando registros…</p>}
          {meetings.isError && <p role="alert">{meetings.error.message}</p>}
          {meetings.data?.length === 0 && <p className="p-5 text-muted-foreground">Nenhum registro encontrado.</p>}
          {meetings.data?.map(item => <article key={item.id} className="rounded-xl border bg-card p-4">
            <button type="button" className="archive-record" aria-expanded={selection === item.id} onClick={() => select(selection === item.id ? null : item.id)}>
              <strong>{item.title}</strong><span>{item.client_name} · {meetingDate(item.started_at)}{item.deleted_at ? " · Lixeira" : ""}</span>
            </button>
            {selection === item.id && <div className="mt-4"><MeetingRecord id={item.id} /></div>}
          </article>)}
        </TabsContent>
        <TabsContent value="editorial" className="space-y-3">
          {editorial.isPending && <p role="status">Carregando conteúdos…</p>}
          {editorial.isError && <p role="alert">{editorial.error.message}</p>}
          {editorial.data?.posts.length === 0 && <p className="p-5 text-muted-foreground">Nenhum conteúdo encontrado.</p>}
          {editorial.data?.posts.map(post => <article key={post.id} className="rounded-xl border bg-card p-4">
            <button type="button" className="archive-record" aria-expanded={selection === post.id} onClick={() => select(selection === post.id ? null : post.id)}>
              <strong>{post.title}</strong><span>{editorial.data.clients.find(client => client.id === post.client_id)?.nome ?? "Cliente arquivado"} · {statusLabels[post.status]}</span>
            </button>
            {selection === post.id && <div className="mt-4"><SocialRecord post={post} /></div>}
          </article>)}
        </TabsContent>
      </Tabs>
    </main>
  </div></SidebarProvider>;
}
