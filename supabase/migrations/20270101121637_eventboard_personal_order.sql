create table public.eb_sort (
 uid uuid not null references auth.users(id) on delete cascade,
 tab smallint not null check(tab in (0,4,6,7)), pref jsonb not null,
 primary key(uid,tab)
);
alter table public.eb_sort enable row level security;
revoke all on public.eb_sort from public,anon,authenticated;
grant select,insert,update on public.eb_sort to service_role;
create function public.eb_identify_rows() returns trigger language plpgsql set search_path='' as $$
declare item jsonb; k text; seen jsonb:='{}'; rows_ jsonb:='[]';
begin
 if new.id <> 'events-v1' or jsonb_typeof(new.donnees->'dossiers') is distinct from 'array' then return new; end if;
 if exists (select 1 from jsonb_array_elements(new.donnees->'dossiers') x group by x->>'rowKey' having count(*)>1 or coalesce(x->>'rowKey','') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') then
  seen:='{}';
  for item in select value from jsonb_array_elements(new.donnees->'dossiers') loop
   k:=item->>'rowKey';
   if k is null or k !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or seen ? k then
    k:=gen_random_uuid()::text;
    item:=jsonb_set(item,'{rowKey}',to_jsonb(k));
   end if;
   seen:=seen||jsonb_build_object(k,true);
   rows_:=rows_||jsonb_build_array(item);
  end loop;
  new.donnees:=jsonb_set(new.donnees,'{dossiers}',rows_);
 end if;
 return new;
end $$;
revoke all on function public.eb_identify_rows() from public,anon,authenticated;
create trigger eb_row_keys before insert or update of donnees on public.parametres for each row execute function public.eb_identify_rows();
update public.parametres set donnees=donnees,version=version+1 where id='events-v1';
