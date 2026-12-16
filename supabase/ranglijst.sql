-- Ranglijst voor Leeuwtje leert vliegen (Supabase).
-- Uitvoeren in Supabase: SQL Editor → New query → dit hele bestand plakken → Run.
-- Je kunt het gerust opnieuw uitvoeren (na een update van dit bestand): wat er al staat blijft staan.
--
-- Elk spel (opslagplek) dat meedoet heeft een eigen willekeurige id (player). Bij een nieuw record stuurt het spel
-- een rij in; de view `ranglijst` pakt per speler per soort de beste. Iedereen mag toevoegen en de ranglijst lezen.
-- De tabel zelf kan niemand lezen, zodat niemand andermans id ziet: de ranglijst laat alleen een sha256 van de id zien.
-- Wissen kan alleen wie de id kent (het spel zelf, met 'Stoppen met meedoen'), en jij in het Supabase-dashboard.

create table if not exists public.records (
  id         bigint generated always as identity primary key,
  player     uuid not null,
  name       text not null check (char_length(name) between 1 and 20),
  kind       text not null check (kind in ('distance', 'height', 'speed', 'duration', 'earned', 'stars')),
  -- in de eenheden van het spel: meter, meter, m/s, seconden, munten, sterren. De grens houdt onzin buiten.
  value      double precision not null check (value > 0 and value < 10000000),
  version    text not null check (char_length(version) between 1 and 16),
  day        integer check (day between 1 and 1000000),
  created_at timestamptz not null default now()
);

-- De vlucht waarin het record gehaald is (leeg bij records van vóór het meedoen, versie '≤…').
alter table public.records add column if not exists f_distance double precision; -- verste punt (m)
alter table public.records add column if not exists f_height   double precision; -- hoogste punt boven de grond (m)
alter table public.records add column if not exists f_speed    double precision; -- topsnelheid (m/s)
alter table public.records add column if not exists f_duration double precision; -- tijd in de lucht (s)
alter table public.records add column if not exists f_time     double precision; -- hele vlucht, schans erbij (s)
alter table public.records add column if not exists f_ramp     double precision; -- hoogste punt van de schans (m)
alter table public.records add column if not exists f_earned   double precision; -- munten verdiend in die vlucht (2.9.0)
alter table public.records add column if not exists f_stars    double precision; -- sterren gevangen in die vlucht (2.9.0)
-- 2.10.0: waarmee je vloog (id's van slee, vlieger, raket, lading, extra vakjes, hoedje, sjaal, pakje en spoor).
-- Klein houden: alleen een object van hooguit 1000 bytes.
alter table public.records add column if not exists kit jsonb;
alter table public.records drop constraint if exists records_kit_check;
alter table public.records add constraint records_kit_check
  check (kit is null or (jsonb_typeof(kit) = 'object' and pg_column_size(kit) < 1000));
-- 2.11.0: wanneer het record gehaald is, volgens het spel (timestamptz = in UTC opgeslagen; het spel laat het in de
-- lokale tijd van wie kijkt zien). Kan iets eerder zijn dan created_at, als er eerst geen internet was. Niet in de toekomst.
alter table public.records add column if not exists achieved_at timestamptz;
alter table public.records drop constraint if exists records_achieved_at_check;
alter table public.records add constraint records_achieved_at_check
  check (achieved_at is null or achieved_at <= created_at + interval '1 day');

-- 2.9.0: twee soorten erbij (meest verdiend en meeste sterren in één vlucht). De check van hierboven geldt alleen
-- voor een nieuwe tabel, dus voor een bestaande tabel opnieuw zetten.
alter table public.records drop constraint if exists records_kind_check;
alter table public.records add constraint records_kind_check
  check (kind in ('distance', 'height', 'speed', 'duration', 'earned', 'stars'));

create index if not exists records_kind_value on public.records (kind, value desc);

alter table public.records enable row level security;

drop policy if exists "iedereen mag lezen" on public.records;   -- (stond er eerst: de tabel was voor iedereen leesbaar)
drop policy if exists "iedereen mag toevoegen" on public.records;
create policy "iedereen mag toevoegen" on public.records for insert to anon with check (true);

revoke all on public.records from anon, authenticated;
grant insert on public.records to anon;

-- Mogelijk valsgespeeld? Geeft de reden, of null als alles klopt (of als het niet te controleren is).
-- Het spel rekent met echte natuurkunde, dus:
--   * je komt nooit verder dan topsnelheid × tijd (de vlucht begint op de schans, vóór x = 0),
--   * en nooit hoger dan de schans + topsnelheid × tijd,
--   * je bent niet langer in de lucht dan de hele vlucht duurt,
--   * en het record moet gelijk zijn aan wat die vlucht haalde,
--   * sterren: hooguit een halve ster per meter die je aflegt (echt is het nog geen tiende).
--   (Hoeveel munten je in een vlucht verdient is niet na te rekenen; daar kijken we alleen of het bij de vlucht hoort.)
-- 5% en 10 m speling voor afronding en de stapjes van de natuurkunde.
create or replace function public.ranglijst_verdacht(r public.records) returns text
language sql immutable as $$
  select case
    when r.version like '≤%' then null                                    -- van vóór het meedoen: niet te controleren
    when r.f_speed is null or r.f_time is null then 'geen vluchtgegevens'
    when abs(r.value - case r.kind when 'distance' then r.f_distance when 'height' then r.f_height
                                   when 'speed' then r.f_speed when 'earned' then r.f_earned
                                   when 'stars' then r.f_stars else r.f_duration end) > 0.05
      then 'record hoort niet bij de vlucht'
    when r.kind = 'stars' and r.f_stars > r.f_speed * r.f_time * 0.5 + 20 then 'te veel sterren voor die vlucht'
    when r.f_distance > r.f_speed * r.f_time * 1.05 + 10 then 'te ver voor die snelheid en tijd'
    when r.f_height > coalesce(r.f_ramp, 0) + r.f_speed * r.f_time * 1.05 + 10 then 'te hoog voor die snelheid en tijd'
    when r.f_duration > r.f_time + 1 then 'langer in de lucht dan de vlucht duurde'
  end
$$;

-- Beste record per speler per soort (met de versie en dag waarop dat record is gehaald), en of het verdacht is.
-- achieved_at: wanneer gehaald. Zonder (records van vóór 2.11.0) het moment van insturen, behalve bij records van
-- vóór het meedoen ('≤versie'): die zijn veel eerder gehaald dan ingestuurd, dus dan weten we het niet.
-- player is hier de sha256 van de id (het spel herkent zo zijn eigen regels, anderen kunnen er niets mee).
-- De view leest de tabel als eigenaar (geen security_invoker), want anon mag de tabel zelf niet lezen.
drop view if exists public.ranglijst;
create view public.ranglijst as
  select distinct on (r.player, r.kind) encode(sha256(convert_to(r.player::text, 'UTF8')), 'hex') as player,
         r.name, r.kind, r.value, r.version, r.day, r.created_at, public.ranglijst_verdacht(r) as suspect, r.kit,
         case when r.version like '≤%' then r.achieved_at else coalesce(r.achieved_at, r.created_at) end as achieved_at
  from public.records r
  order by r.player, r.kind, r.value desc, r.created_at;

revoke all on public.ranglijst from anon, authenticated;
grant select on public.ranglijst to anon;

-- Zelfde, maar per versie: beste record per speler per soort per versie (voor het versiefilter in het spel).
-- v = de versie zonder '≤', zodat '≤2.8.3' (van vóór het meedoen) bij 2.8.3 hoort.
drop view if exists public.ranglijst_per_versie;
create view public.ranglijst_per_versie as
  select distinct on (r.player, r.kind, ltrim(r.version, '≤')) encode(sha256(convert_to(r.player::text, 'UTF8')), 'hex') as player,
         r.name, r.kind, r.value, r.version, ltrim(r.version, '≤') as v, r.day, r.created_at, public.ranglijst_verdacht(r) as suspect, r.kit,
         case when r.version like '≤%' then r.achieved_at else coalesce(r.achieved_at, r.created_at) end as achieved_at
  from public.records r
  order by r.player, r.kind, ltrim(r.version, '≤'), r.value desc, r.created_at;

revoke all on public.ranglijst_per_versie from anon, authenticated;
grant select on public.ranglijst_per_versie to anon;

-- Stoppen met meedoen: wist alle records van deze speler. Alleen wie de (geheime) id kent kan dit.
create or replace function public.ranglijst_stoppen(p uuid) returns integer
language sql security definer set search_path = public as $$
  with weg as (delete from public.records where player = p returning 1)
  select count(*)::integer from weg
$$;
revoke all on function public.ranglijst_stoppen(uuid) from public, anon, authenticated;
grant execute on function public.ranglijst_stoppen(uuid) to anon;

-- 2.10.0: elke naam maar één keer op de ranglijst, hoofdletters tellen niet mee ('Chris' en 'chris' zijn dezelfde).
-- Een record met een naam die al bij een andere speler hoort, wordt geweigerd met de melding 'naam_bezet'.
-- Wie stopt met meedoen, geeft zijn naam weer vrij (zijn records worden gewist).
create index if not exists records_naam on public.records (lower(name));

create or replace function public.records_naam_uniek() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.records where lower(name) = lower(new.name) and player <> new.player) then
    raise exception 'naam_bezet' using errcode = '23505';
  end if;
  return new;
end
$$;
drop trigger if exists records_naam_uniek on public.records;
create trigger records_naam_uniek before insert on public.records for each row execute function public.records_naam_uniek();

-- Is deze naam nog vrij? (voor het spel, bij meedoen of een nieuwe naam kiezen). p = je eigen id: je eigen naam telt niet als bezet.
create or replace function public.ranglijst_naam_vrij(n text, p uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.records where lower(name) = lower(btrim(n)) and (p is null or player <> p))
$$;
revoke all on function public.ranglijst_naam_vrij(text, uuid) from public, anon, authenticated;
grant execute on function public.ranglijst_naam_vrij(text, uuid) to anon;
