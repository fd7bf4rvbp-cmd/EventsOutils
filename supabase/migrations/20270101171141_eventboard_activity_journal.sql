create table public.eb_journal(
 id bigint generated always as identity primary key, created_at timestamptz not null default now(),
 actor uuid, initials text not null, section text not null, target text not null, label text not null,
 field text not null, before_val jsonb, after_val jsonb, position_idx integer, reversal bigint unique
);
alter table public.eb_journal enable row level security;
revoke all on public.eb_journal from public,anon,authenticated;
grant select,insert on public.eb_journal to service_role;
create index eb_journal_target on public.eb_journal(section,target,id);
create function public.eb_letters(u uuid) returns text language sql stable set search_path='' as $$
 select case when u='999adff2-377f-40ef-9a34-21a1ff2db82a' then 'JB' else coalesce((select upper(left(trim(full_name),1)||case when trim(full_name) ~ '[[:space:]]' then left(regexp_replace(trim(full_name),'.*[[:space:]]',''),1) else substr(trim(full_name),2,1) end) from public.eb_access where uid=u),'—') end
$$;
revoke all on function public.eb_letters(uuid) from public,anon,authenticated;
create function public.eb_journal_write() returns trigger language plpgsql security definer set search_path='' as $$
declare
 u uuid; sig text; h jsonb; rev bigint; cat text; keyname text; r record; k text; title text; a jsonb; b jsonb; item jsonb; lst jsonb; changed boolean:=false;
begin
 if tg_table_name='eb_access' then
  if tg_op='UPDATE' and new.changed=old.changed then return new; end if;
  u:=coalesce(new.actor,old.actor);
  insert into public.eb_journal(actor,initials,section,target,label,field,before_val,after_val)
  values(u,public.eb_letters(u),'accounts',coalesce(new.uid,old.uid)::text,coalesce(new.full_name,old.full_name),tg_op,to_jsonb(old)-'email'-'last_seen',to_jsonb(new)-'email'-'last_seen');
  return coalesce(new,old);
 elsif tg_table_name='eb_sort' then
  if tg_op='UPDATE' and new.pref=old.pref then return new; end if;
  insert into public.eb_journal(actor,initials,section,target,label,field) values(new.uid,public.eb_letters(new.uid),'sort',new.tab::text,'Tri personnel',new.pref->>'mode');
  return new;
 end if;
 if new.id<>'events-v1' then return new; end if;
 h:=coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb;
 u:=auth.uid();
 if auth.role()='service_role' then
  u:=(h->>'x-eb-actor')::uuid; rev:=(h->>'x-eb-reversal')::bigint;
 end if;
 sig:=public.eb_letters(u);
 lst:='[]';
 for item in select value from jsonb_array_elements(new.donnees->'stock') loop
  if coalesce(item->>'stockKey','') !~ '^[0-9a-f-]{36}$' then item:=item||jsonb_build_object('stockKey',gen_random_uuid());changed:=true;end if;
  lst:=lst||jsonb_build_array(item);
 end loop;
 if changed then new.donnees:=jsonb_set(new.donnees,'{stock}',lst);end if;
 foreach cat in array array['dossiers','stock'] loop
  if new.donnees->cat is not distinct from old.donnees->cat then continue; end if;
  keyname:=case when cat='dossiers' then 'rowKey' else 'stockKey' end;
  for r in
   with x as(select value v,value->>keyname ky,ordinality pos from jsonb_array_elements(old.donnees->cat) with ordinality),
        y as(select value v,value->>keyname ky,ordinality pos from jsonb_array_elements(new.donnees->cat) with ordinality)
   select x.v ov,y.v nv,coalesce(x.ky,y.ky) uid,coalesce(x.pos,y.pos)-1 pos from x full join y using(ky) where x.v is distinct from y.v
  loop
   a:=r.ov;b:=r.nv;
   title:=coalesce(b->>'name',a->>'name',b->>'serial',a->>'serial','Sans titre');
   if a is null or b is null then
    insert into public.eb_journal(actor,initials,section,target,label,field,before_val,after_val,position_idx,reversal)
    values(u,sig,cat,r.uid,title,'*',a,b,r.pos,rev);
    rev:=null;
   else
    for k in select jsonb_object_keys(a||b) loop
     if a->k is not distinct from b->k or (k in ('thread','quotes') and coalesce(a->>k,'[]')=coalesce(b->>k,'[]')) then continue;end if;
     insert into public.eb_journal(actor,initials,section,target,label,field,before_val,after_val,reversal)
     values(u,sig,cat,r.uid,title,k,a->k,b->k,rev);
     rev:=null;
    end loop;
   end if;
  end loop;
 end loop;
 for k in select jsonb_object_keys(old.donnees||new.donnees) loop
  if k in ('stock','dossiers') or old.donnees->k is not distinct from new.donnees->k then continue;end if;
  insert into public.eb_journal(actor,initials,section,target,label,field,before_val,after_val,reversal)
  values(u,sig,'settings',k,'Présentation',k,old.donnees->k,new.donnees->k,rev);
  rev:=null;
 end loop;
 return new;
end $$;
revoke all on function public.eb_journal_write() from public,anon,authenticated;
update public.parametres p set donnees=jsonb_set(donnees,'{stock}',(select jsonb_agg(x||jsonb_build_object('stockKey',gen_random_uuid()) order by n) from jsonb_array_elements(p.donnees->'stock') with ordinality t(x,n))),version=version+1 where id='events-v1' and jsonb_array_length(donnees->'stock')>0;
create trigger zz_eb_journal before update of donnees on public.parametres for each row execute function public.eb_journal_write();
create trigger eb_account_journal after insert or update or delete on public.eb_access for each row execute function public.eb_journal_write();
create trigger eb_sort_journal after insert or update on public.eb_sort for each row execute function public.eb_journal_write();
insert into public.eb_journal(actor,initials,section,target,label,field,created_at)
 select actor,public.eb_letters(actor),'accounts',subject::text,coalesce((select full_name from public.eb_access where uid=subject),'Ancien compte'),operation,created_at from public.eb_history;
