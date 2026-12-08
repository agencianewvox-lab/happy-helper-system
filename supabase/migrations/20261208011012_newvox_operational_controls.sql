alter table public.report_configs add column confirmed_sender_phone text;
alter table public.report_connections add column dispatch_blocked boolean not null default false;
update public.report_configs set enabled=false,review_required=true,version=version+1,preview_hash=null
where enabled and confirmed_sender_phone is null;

alter table public.profiles add column disabled_at timestamptz;
create table app_private.newvox_staff_offboarding (
 id bigint generated always as identity primary key,
 actor uuid not null references auth.users(id),
 target uuid not null references auth.users(id),
 occurred_at timestamptz not null default now(),
 paused_reports integer not null
);
revoke all on app_private.newvox_staff_offboarding from public,anon,authenticated;

create function public.newvox_pause_reports(target_owner uuid, target_client uuid, block_connection boolean)
returns integer language plpgsql security invoker set search_path='' as $$
declare changed integer;
begin
 if (target_owner is null and target_client is null) or (block_connection and target_owner is null) then raise exception 'invalid target';end if;
 update public.report_configs set enabled=false,review_required=true,version=version+1,preview_hash=null,
   confirmed_sender_phone=null,updated_at=now()
   where (target_owner is null or owner_user_id=target_owner) and (target_client is null or client_id=target_client);
 get diagnostics changed = row_count;
 if block_connection then
  update public.report_connections set dispatch_blocked=true,status='disconnected',phone=null,updated_at=now() where user_id=target_owner;
 end if;
 return changed;
end $$;
revoke all on function public.newvox_pause_reports(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.newvox_pause_reports(uuid,uuid,boolean) to service_role;

create function public.newvox_disable_staff(actor_id uuid,target_profile uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p public.profiles; paused integer;
begin
 if not exists(select 1 from public.profiles a join auth.users u on u.id=a.user_id where a.user_id=actor_id and a.is_master and a.disabled_at is null and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<now()) then raise exception 'master required';end if;
 select * into p from public.profiles where id=target_profile for update;
 if p.id is null or p.is_master or p.user_id=actor_id then raise exception 'protected profile';end if;
 if p.disabled_at is not null then return jsonb_build_object('ok',true,'alreadyDisabled',true);end if;
 -- Stop authorization before revoking sessions. Keep the identity and all authored history.
 paused:=public.newvox_pause_reports(p.user_id,null,true);
 update auth.users set banned_until=now()+interval '100 years',updated_at=now() where id=p.user_id;
 delete from auth.sessions where user_id=p.user_id;
 update public.profiles set disabled_at=now() where id=p.id;
 insert into app_private.newvox_staff_offboarding(actor,target,paused_reports) values(actor_id,p.user_id,paused);
 return jsonb_build_object('ok',true,'pausedReports',paused);
end $$;
revoke all on function public.newvox_disable_staff(uuid,uuid) from public,anon,authenticated;
grant execute on function public.newvox_disable_staff(uuid,uuid) to service_role;

create function app_private.newvox_report_scheduler_active() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from cron.job where jobname='panel-report-scheduler' and active)
$$;
revoke all on function app_private.newvox_report_scheduler_active() from public,anon,authenticated;
grant execute on function app_private.newvox_report_scheduler_active() to service_role;

create or replace function public.authorize_panel_report_dispatch(target_run uuid, expected_lease uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
declare r public.report_runs; g public.whatsapp_grupos; c public.report_configs; s public.report_sources;
begin
 select * into r from public.report_runs where id=target_run for update;
 if r.id is null or r.status<>'processing' or r.expires_at<=now() or r.lease_token is distinct from expected_lease then return false;end if;
 select * into g from public.whatsapp_grupos where id=r.client_id for share;
 select * into c from public.report_configs where client_id=r.client_id for share;
 select * into s from public.report_sources where client_id=r.client_id for share;
 if not public.panel_report_sender_allowed(r.client_id,r.owner_user_id) or g.archived_at is not null
 or g.group_id is distinct from r.snapshot->>'groupId' or g.ad_account_id is distinct from r.snapshot->>'account'
 or (coalesce(r.snapshot->'settings'->>'dataMode','crm_meta')<>'meta' and (s.version is null or s.version is distinct from (r.snapshot->'source'->>'version')::integer))
 or (not coalesce((r.snapshot->>'manual')::boolean,false) and
   (c.client_id is null or not c.enabled or c.review_required or c.version is distinct from (r.snapshot->>'configVersion')::integer
     or c.confirmed_sender_phone is null or not app_private.newvox_report_scheduler_active()))
 or not exists(select 1 from public.report_connections where user_id=r.owner_user_id and not dispatch_blocked and status='open'
   and last_checked_at>now()-interval '2 minutes' and phone=case when coalesce((r.snapshot->>'manual')::boolean,false)
   then r.snapshot->'prepared'->>'senderPhone' else c.confirmed_sender_phone end)
 then return false;end if;
 update public.report_runs set status='sending',dispatch_started_at=now() where id=r.id and status='processing';
 return found;
end $$;

create index newvox_report_history_by_client on public.report_runs(client_id,created_at desc,id desc);
create function public.newvox_last_client_reports() returns setof public.report_runs
language sql stable security invoker set search_path='' as $$
 select distinct on (r.client_id) r.* from public.report_runs r order by r.client_id,r.created_at desc,r.id desc
$$;
revoke all on function public.newvox_last_client_reports() from public,anon;
grant execute on function public.newvox_last_client_reports() to authenticated;

create table public.newvox_contracts (
 id uuid primary key default gen_random_uuid(),
 client_id uuid not null references public.whatsapp_grupos(id),
 document_token uuid not null unique,
 title text not null,
 document_status text not null check (document_status in ('pending','signed','refused','cancelled','unknown')),
 signed_count integer not null check (signed_count >= 0),
 signer_count integer not null check (signer_count >= signed_count),
 checked_at timestamptz not null default now(),
 added_at timestamptz not null default now(),
 added_by uuid references auth.users(id)
);
alter table public.newvox_contracts enable row level security;
revoke all on public.newvox_contracts from public,anon,authenticated;
grant select,insert,update on public.newvox_contracts to service_role;

alter table public.pending_demand_resolutions
 add column source_message_id uuid,
 add column assignee_user_id uuid references auth.users(id),
 add column evidence text,
 add column proposed_action text;
create unique index newvox_pending_source on public.pending_demand_resolutions (group_id, source_message_id);

create table app_private.newvox_automation_audit (
 id bigint generated always as identity primary key, actor uuid not null references auth.users(id),
 automation text not null, enabled boolean not null, occurred_at timestamptz not null default now()
);
revoke all on app_private.newvox_automation_audit from public,anon,authenticated;
create table app_private.newvox_pending_control (singleton boolean primary key default true check(singleton), active_since timestamptz);
insert into app_private.newvox_pending_control default values;
revoke all on app_private.newvox_pending_control from public,anon,authenticated;

create table app_private.newvox_prompt_versions (
 id bigint generated always as identity primary key, prompt_key text not null,
 prompt_value text not null, recorded_at timestamptz not null default now(), changed_by text
);
revoke all on app_private.newvox_prompt_versions from public,anon,authenticated;
create function app_private.newvox_record_prompt_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' or old.prompt_value is distinct from new.prompt_value then
  insert into app_private.newvox_prompt_versions(prompt_key,prompt_value,changed_by)
  values(new.prompt_key,new.prompt_value,coalesce(auth.uid()::text,new.updated_by));
 end if;
 return new;
end $$;
revoke all on function app_private.newvox_record_prompt_version() from public,anon,authenticated;
insert into app_private.newvox_prompt_versions(prompt_key,prompt_value,changed_by)
select prompt_key,prompt_value,updated_by from public.ai_prompts_config;
create trigger newvox_prompt_history after insert or update of prompt_value on public.ai_prompts_config
for each row execute function app_private.newvox_record_prompt_version();
insert into public.ai_prompts_config(prompt_key,prompt_value,prompt_label,prompt_category,description)
values ('pending_context_guidance','Considere pedido, histórico, compromisso, evidência de entrega e responsável. Separe dúvida, sugestão e ação ainda em aberto.','Contexto das pendências da carteira','Pendências','Usado pela análise de grupos. Alterações ficam registradas.')
on conflict (prompt_key) do nothing;

create function public.newvox_pending_runtime() returns jsonb
language sql stable security definer set search_path='' as $$
 select case when app_private.is_staff() or nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role'='service_role'
 then jsonb_build_object('activeSince',(select active_since from app_private.newvox_pending_control),
 'guidance',(select prompt_value from public.ai_prompts_config where prompt_key='pending_context_guidance'))
 else '{}'::jsonb end
$$;
revoke all on function public.newvox_pending_runtime() from public,anon;
grant execute on function public.newvox_pending_runtime() to authenticated,service_role;

create function public.newvox_automation_controls(actor_id uuid, automation text, enable_automation boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare item cron.job;
begin
 if not exists(select 1 from public.profiles a join auth.users u on u.id=a.user_id where a.user_id=actor_id and a.is_master and a.disabled_at is null and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<now()) then raise exception 'master required';end if;
 if automation is not null then
  if enable_automation is null then raise exception 'state required';end if;
  if automation='pending-context' then
    update app_private.newvox_pending_control set active_since=case when enable_automation then now() else null end
    where (active_since is not null) is distinct from enable_automation;
    if found then insert into app_private.newvox_automation_audit(actor,automation,enabled) values(actor_id,automation,enable_automation);end if;
  else
    if automation not in ('calculate-nps-predictions-6h','daily-feedback-18h-brt','executive-briefing-7am','panel-audio-onboarding','panel-report-scheduler') then raise exception 'automation not managed';end if;
    select * into strict item from cron.job where jobname=automation for update;
    if item.active is distinct from enable_automation then
      if automation='panel-report-scheduler' then
        update public.report_configs set last_evaluated_at=now(),updated_at=now(),version=version+1 where enabled;
      end if;
      perform cron.alter_job(item.jobid,active:=enable_automation);
      insert into app_private.newvox_automation_audit(actor,automation,enabled) values(actor_id,automation,enable_automation);
    end if;
  end if;
 end if;
 return jsonb_build_object(
 'jobs',coalesce((select jsonb_agg(jsonb_build_object('key',j.jobname,'schedule',j.schedule,'active',j.active,
    'lastStarted',h.start_time,'lastStatus',h.status) order by j.jobname)
  from cron.job j left join lateral(select d.start_time,d.status from cron.job_run_details d where d.jobid=j.jobid order by d.runid desc limit 1) h on true
  where j.jobname in ('calculate-nps-predictions-6h','daily-feedback-18h-brt','executive-briefing-7am','panel-audio-onboarding','panel-report-scheduler')),'[]'::jsonb),
 'pendingActive',exists(select 1 from app_private.newvox_pending_control where active_since is not null));
end $$;
revoke all on function public.newvox_automation_controls(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.newvox_automation_controls(uuid,text,boolean) to service_role;
