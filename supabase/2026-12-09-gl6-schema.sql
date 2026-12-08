-- GL6-App (Gesellschaftslehre Klasse 6) in der gemeinsamen Supabase mit Info5/Info7.
-- Eigene Tabellen und Funktionen mit Vorsilbe gl_: Info5 und Info7 sehen davon nichts.
-- Geteilt werden nur lehrkraefte/ist_lehrkraft() (Login) und ferien (pflegt Info5).

create table if not exists gl_klassen(
  klasse text primary key check (klasse ~ '^[0-9A-ZÄÖÜ][0-9A-ZÄÖÜ-]{0,11}$'),
  lehrkraft uuid not null references auth.users(id) on delete restrict,
  modus text not null default 'woche' check (modus in ('woche','frei','tag')),
  start date,
  angelegt timestamptz not null default now(),
  geaendert timestamptz not null default now(),
  stationen jsonb not null default '{}'::jsonb check (jsonb_typeof(stationen)='object' and length(stationen::text)<=4000),
  check (modus<>'woche' or start is not null));
create unique index if not exists gl_klassen_name_gross_klein on gl_klassen(lower(klasse));

create table if not exists gl_kinder(
  id uuid primary key default gen_random_uuid(),
  klasse text not null, tier text not null check (length(tier)<=20),
  token uuid, geraet text, aktiv_seit timestamptz,
  erstellt timestamptz not null default now(),
  gruppe smallint check (gruppe in (1,2)),
  unique(klasse,tier));

create table if not exists gl_staende(
  kind_id uuid not null references gl_kinder(id) on delete cascade,
  station text not null, prog jsonb not null,
  geaendert timestamptz not null default now(),
  primary key(kind_id,station));

create table if not exists gl_freigaben(klasse text primary key, offen_bis timestamptz, zu_bis timestamptz);

create table if not exists gl_stundenplan(
  klasse text not null, tag int not null, von time not null, min int not null,
  puffer int not null default 5, gruppe smallint check (gruppe is null or gruppe in (1,2)));

create table if not exists gl_abschluesse(
  id bigint generated always as identity primary key,
  kind_id uuid not null, klasse text not null, tier text not null, station text not null,
  punkte int, max int, note text, fehlversuche int, minuten int,
  fertig_am timestamptz not null, eingetragen timestamptz not null default now(),
  unique(kind_id,station,fertig_am));

create table if not exists gl_lehrer_daten(
  user_id uuid primary key references auth.users(id),
  inhalt text not null, geaendert timestamptz not null default now());

-- ---------- Hilfsfunktionen ----------
create or replace function gl_meine_klasse(p_klasse text) returns boolean language sql stable security definer set search_path to 'public' as
$$ select ist_lehrkraft() and exists(select 1 from gl_klassen where klasse=p_klasse and lehrkraft=auth.uid()) $$;

create or replace function gl_klasse_offen(p_klasse text) returns boolean language sql stable security definer set search_path to 'public' as $$
  with j as (select (now() at time zone 'Europe/Berlin') as t), f as (select * from gl_freigaben where klasse=p_klasse)
  select case
    when exists(select 1 from f where zu_bis>now()) then false
    when exists(select 1 from f where offen_bis>now()) then true
    when exists(select 1 from ferien, j where j.t::date between ferien.von and ferien.bis) then false
    else exists(select 1 from gl_stundenplan s, j where s.klasse=p_klasse and s.tag=extract(isodow from j.t)
           and j.t::time >= s.von - make_interval(mins=>s.puffer) and j.t::time < s.von + make_interval(mins=>s.min))
  end $$;

create or replace function gl_aktuelle_gruppe(p_klasse text) returns smallint language sql stable security definer set search_path to 'public' as $$
  with j as (select (now() at time zone 'Europe/Berlin') as t)
  select s.gruppe from gl_stundenplan s, j where s.klasse=p_klasse and s.gruppe is not null and s.tag=extract(isodow from j.t)
    and j.t::time >= s.von - make_interval(mins=>s.puffer) and j.t::time < s.von + make_interval(mins=>s.min)
  order by s.von limit 1 $$;

create or replace function gl_unterricht_schreiben(p_klasse text, p_stunden jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if jsonb_typeof(p_stunden)<>'array' then raise exception 'Stunden fehlen'; end if;
  n:=jsonb_array_length(p_stunden);
  if n<1 or n>12 then raise exception 'Zwischen 1 und 12 Stunden'; end if;
  if exists(select 1 from jsonb_to_recordset(p_stunden) as x(tag int, von time, min int, gruppe smallint)
            where x.tag not between 1 and 5 or x.von is null or x.min not between 15 and 180
               or x.von < '07:00' or x.von + make_interval(mins=>x.min) > '18:00' or (x.gruppe is not null and x.gruppe not in (1,2))) then
    raise exception 'Ungültige Stunde'; end if;
  delete from gl_stundenplan where klasse=p_klasse;
  insert into gl_stundenplan(klasse,tag,von,min,gruppe,puffer)
    select p_klasse,x.tag,x.von,x.min,x.gruppe,5 from jsonb_to_recordset(p_stunden) as x(tag int, von time, min int, gruppe smallint);
end $$;

create or replace function gl_abschluss_merken() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare k gl_kinder; e jsonb;
begin
  if new.prog ? 'fertig' and (new.prog->>'fertig') is not null then
    select * into k from gl_kinder where id=new.kind_id;
    e:=coalesce(new.prog->'erg','{}'::jsonb);
    insert into gl_abschluesse(kind_id,klasse,tier,station,punkte,max,note,fehlversuche,minuten,fertig_am)
    values(new.kind_id,coalesce(k.klasse,'?'),coalesce(k.tier,'?'),new.station,(e->>'p')::int,(e->>'max')::int,e->>'z',(e->>'f')::int,
           round(coalesce((new.prog->>'aktiv')::numeric,0)/60000)::int, to_timestamp((new.prog->>'fertig')::bigint/1000.0))
    on conflict (kind_id,station,fertig_am) do update
      set punkte=excluded.punkte, note=excluded.note, minuten=excluded.minuten
      where excluded.punkte > gl_abschluesse.punkte;
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists t_gl_abschluss on gl_staende;
create trigger t_gl_abschluss after insert or update on gl_staende for each row execute function gl_abschluss_merken();

-- ---------- Kinder (anon) ----------
create or replace function gl_offene_klassen(p_klassen text[]) returns text[] language sql stable security definer set search_path to 'public' as
$$ select coalesce(array_agg(k),'{}') from unnest(p_klassen) k where gl_klasse_offen(k) $$;

create or replace function gl_kind_tiere(p_klasse text, p_geraet text) returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object('offen',gl_klasse_offen(p_klasse),'gruppe',gl_aktuelle_gruppe(p_klasse),'liste',coalesce((select json_agg(json_build_object(
      'tier',k.tier,'besetzt',(k.token is not null and k.geraet is not null and k.aktiv_seit > now()-interval '90 seconds'
                               and k.geraet is distinct from p_geraet),
      'fremd',(k.gruppe is not null and gl_aktuelle_gruppe(p_klasse) is not null and k.gruppe<>gl_aktuelle_gruppe(p_klasse))) order by k.erstellt)
    from gl_kinder k where k.klasse=p_klasse),'[]'::json)) $$;

create or replace function gl_kind_neu(p_klasse text, p_tier text, p_geraet text) returns json language plpgsql security definer set search_path to 'public' as $$
declare t uuid;
begin
  if not gl_klasse_offen(p_klasse) then return json_build_object('fehler','zu'); end if;
  if p_tier is null or length(p_tier)>20 then return json_build_object('fehler','unbekannt'); end if;
  if (select count(*) from gl_kinder where klasse=p_klasse)>=40 then return json_build_object('fehler','voll'); end if;
  t:=gen_random_uuid();
  insert into gl_kinder(klasse,tier,token,geraet,aktiv_seit) values(p_klasse,p_tier,t,p_geraet,now());
  return json_build_object('token',t,'staende','{}'::json);
exception when unique_violation then return json_build_object('fehler','vergeben');
end $$;

create or replace function gl_kind_anmelden(p_klasse text, p_tier text, p_geraet text) returns json language plpgsql security definer set search_path to 'public' as $$
declare k gl_kinder; t uuid; g smallint;
begin
  if not gl_klasse_offen(p_klasse) then return json_build_object('fehler','zu'); end if;
  select * into k from gl_kinder where klasse=p_klasse and tier=p_tier for update;
  if not found then return json_build_object('fehler','unbekannt'); end if;
  g:=gl_aktuelle_gruppe(p_klasse);
  if k.gruppe is not null and g is not null and k.gruppe<>g then return json_build_object('fehler','fremd'); end if;
  if k.token is not null and k.geraet is not null and k.aktiv_seit > now()-interval '90 seconds' and k.geraet is distinct from p_geraet then
    return json_build_object('fehler','besetzt'); end if;
  t:=gen_random_uuid();
  update gl_kinder set token=t, geraet=p_geraet, aktiv_seit=now() where id=k.id;
  return json_build_object('token',t,'staende',coalesce((select json_object_agg(station,prog) from gl_staende where kind_id=k.id),'{}'::json));
end $$;

create or replace function gl_kind_speichern(p_token uuid, p_station text, p_prog jsonb) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare kid uuid;
begin
  select id into kid from gl_kinder where token=p_token;
  if kid is null then return false; end if;
  if length(p_prog::text)>60000 or length(p_station)>40 then return false; end if;
  insert into gl_staende(kind_id,station,prog,geaendert) values(kid,p_station,p_prog - 'stern' - 'lnote',now())
    on conflict(kind_id,station) do update set
      prog=(excluded.prog - 'stern' - 'lnote')
        || case when gl_staende.prog ? 'stern' and (gl_staende.prog->'start') is not distinct from (excluded.prog->'start')
                then jsonb_build_object('stern',gl_staende.prog->'stern') else '{}'::jsonb end
        || case when gl_staende.prog ? 'lnote' then jsonb_build_object('lnote',gl_staende.prog->'lnote') else '{}'::jsonb end
        || case when gl_staende.prog ? 'lnote' and gl_staende.prog ? 'fertig' and not (excluded.prog ? 'fertig')
                then jsonb_build_object('fertig',gl_staende.prog->'fertig','erg',gl_staende.prog->'erg') else '{}'::jsonb end,
      geaendert=now();
  update gl_kinder set aktiv_seit=now() where id=kid and geraet is not null;
  return true;
end $$;

create or replace function gl_kind_lebt(p_token uuid, p_geraet text) returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if p_token is null or length(coalesce(p_geraet,''))>40 then return false; end if;
  update gl_kinder set aktiv_seit=now(), geraet=p_geraet where token=p_token;
  return found;
end $$;

create or replace function gl_kind_pause(p_token uuid) returns void language sql security definer set search_path to 'public' as
$$ update gl_kinder set geraet=null, aktiv_seit=now()-interval '1 day' where token=p_token $$;

create or replace function gl_kind_tschuess(text) returns void language plpgsql security definer set search_path to 'public' as $$
declare t uuid;
begin
  begin t := $1::uuid; exception when others then return; end;
  update gl_kinder set geraet=null, aktiv_seit=now()-interval '1 day' where token=t;
end $$;

create or replace function gl_kind_abmelden(p_token uuid) returns void language sql security definer set search_path to 'public' as
$$ update gl_kinder set token=null, geraet=null where token=p_token $$;

create or replace function gl_plan_alle() returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object(
    'klassen',coalesce((select json_agg(json_build_object('klasse',klasse,'modus',modus,'start',start,'stationen',stationen) order by klasse) from gl_klassen),'[]'::json),
    'plan',coalesce((select json_agg(json_build_object('klasse',s.klasse,'tag',s.tag,'von',to_char(s.von,'HH24:MI'),'min',s.min,'gruppe',s.gruppe) order by s.klasse,s.tag,s.von)
                     from gl_stundenplan s join gl_klassen k on k.klasse=s.klasse),'[]'::json)) $$;

-- ---------- Lehrkraft ----------
create or replace function gl_klasse_anlegen(p_klasse text, p_modus text, p_start date, p_stunden jsonb) returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if not ist_lehrkraft() then raise exception 'Nur für Lehrkräfte'; end if;
  if exists(select 1 from gl_klassen where lower(klasse)=lower(p_klasse)) then return false; end if;
  insert into gl_klassen(klasse,lehrkraft,modus,start) values(p_klasse,auth.uid(),p_modus,p_start);
  perform gl_unterricht_schreiben(p_klasse,p_stunden);
  return true;
exception when unique_violation then return false;
end $$;

create or replace function gl_klasse_unterricht(p_klasse text, p_stunden jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not gl_meine_klasse(p_klasse) then raise exception 'Nicht deine Klasse'; end if;
  perform gl_unterricht_schreiben(p_klasse,p_stunden);
end $$;

-- ---------- Rechte ----------
alter table gl_klassen enable row level security;
alter table gl_kinder enable row level security;
alter table gl_staende enable row level security;
alter table gl_freigaben enable row level security;
alter table gl_stundenplan enable row level security;
alter table gl_abschluesse enable row level security;
alter table gl_lehrer_daten enable row level security;
drop policy if exists k_lesen on gl_klassen; create policy k_lesen on gl_klassen for select to authenticated using (lehrkraft=auth.uid() and ist_lehrkraft());
drop policy if exists k_aendern on gl_klassen; create policy k_aendern on gl_klassen for update to authenticated using (lehrkraft=auth.uid() and ist_lehrkraft()) with check (lehrkraft=auth.uid());
drop policy if exists l_eigene on gl_kinder; create policy l_eigene on gl_kinder for all to authenticated using (gl_meine_klasse(klasse)) with check (gl_meine_klasse(klasse));
drop policy if exists l_eigene on gl_staende; create policy l_eigene on gl_staende for all to authenticated
  using (exists(select 1 from gl_kinder k where k.id=gl_staende.kind_id and gl_meine_klasse(k.klasse)))
  with check (exists(select 1 from gl_kinder k where k.id=gl_staende.kind_id and gl_meine_klasse(k.klasse)));
drop policy if exists l_eigene on gl_freigaben; create policy l_eigene on gl_freigaben for all to authenticated using (gl_meine_klasse(klasse)) with check (gl_meine_klasse(klasse));
drop policy if exists l_eigene on gl_stundenplan; create policy l_eigene on gl_stundenplan for select to authenticated using (gl_meine_klasse(klasse));
drop policy if exists a_lesen on gl_abschluesse; create policy a_lesen on gl_abschluesse for select to authenticated using (gl_meine_klasse(klasse));
drop policy if exists ld_eigene on gl_lehrer_daten; create policy ld_eigene on gl_lehrer_daten for all to authenticated using (user_id=auth.uid() and ist_lehrkraft()) with check (user_id=auth.uid() and ist_lehrkraft());

revoke all on gl_klassen, gl_kinder, gl_staende, gl_freigaben, gl_stundenplan, gl_abschluesse, gl_lehrer_daten from anon;
revoke execute on function gl_unterricht_schreiben(text,jsonb), gl_abschluss_merken() from public, anon, authenticated;
revoke execute on function gl_klasse_anlegen(text,text,date,jsonb), gl_klasse_unterricht(text,jsonb) from public, anon;
grant execute on function gl_klasse_anlegen(text,text,date,jsonb), gl_klasse_unterricht(text,jsonb) to authenticated;

-- ---------- Start: Klassen 6D/6E mit Halbgruppen (Pilot ab 14.12.2026) ----------
insert into gl_klassen(klasse,lehrkraft,modus,start)
  select k, (select user_id from lehrkraefte limit 1), 'woche', date '2026-12-14' from unnest(array['6D','6E']) k
  on conflict (klasse) do nothing;
select gl_unterricht_schreiben('6D','[{"tag":4,"von":"10:20","min":60,"gruppe":1},{"tag":5,"von":"11:25","min":60,"gruppe":1},
  {"tag":2,"von":"11:25","min":60,"gruppe":2},{"tag":4,"von":"11:25","min":60,"gruppe":2}]'::jsonb);
select gl_unterricht_schreiben('6E','[{"tag":1,"von":"13:40","min":60,"gruppe":1},{"tag":2,"von":"08:00","min":60,"gruppe":1},
  {"tag":1,"von":"10:20","min":60,"gruppe":2},{"tag":2,"von":"09:05","min":60,"gruppe":2}]'::jsonb);
select klasse, start, (select count(*) from gl_stundenplan s where s.klasse=k.klasse) as stunden from gl_klassen k;
