create or replace function public.newvox_automation_controls(actor_id uuid, automation text, enable_automation boolean)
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
    -- Serialize panel toggles without requiring UPDATE privileges on the managed pg_cron table.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('newvox_automation_controls'), pg_catalog.hashtext(automation));
    select * into strict item from cron.job where jobname=automation;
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
