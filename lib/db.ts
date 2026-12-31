import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { seedState } from "./unimal";
import type { AppState, AvailabilityReport, CapGampong, Inquiry, Occupancy, Property, Unit } from "./types";

type Sql = NeonQueryFunction<false, false>;

let client: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function getSql(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur di environment.");
  client ??= neon(url);
  return client;
}

function textArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

function capGampong(value: unknown): CapGampong | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Partial<CapGampong>;
  if (typeof raw.keuchik !== "string" || typeof raw.gampong !== "string" || typeof raw.verifiedAt !== "string") return undefined;
  return { keuchik: raw.keuchik, gampong: raw.gampong, verifiedAt: raw.verifiedAt };
}

async function runSchema(sql: Sql) {
  await sql`
    create table if not exists app_meta (
      key text primary key,
      value text not null
    )
  `;
  await sql`
    create table if not exists properties (
      id text primary key,
      slug text not null unique,
      name text not null,
      type text not null,
      owner_name text not null,
      owner_phone text not null,
      owner_verified boolean not null default false,
      gampong text not null default '',
      district text not null default '',
      city text not null default '',
      address text not null default '',
      lat double precision not null default 5.55,
      lng double precision not null default 95.32,
      gender_policy text not null default 'putri',
      syariah_flags jsonb not null default '[]'::jsonb,
      facilities jsonb not null default '[]'::jsonb,
      rules jsonb not null default '[]'::jsonb,
      description text not null default '',
      confirmed_at text not null,
      cap_gampong jsonb,
      seasonal_note text,
      listing_kind text not null default 'managed',
      source_urls jsonb not null default '[]'::jsonb,
      data_note text,
      sort_order integer not null default 0
    )
  `;
  await sql`alter table properties add column if not exists listing_kind text not null default 'managed'`;
  await sql`alter table properties add column if not exists source_urls jsonb not null default '[]'::jsonb`;
  await sql`alter table properties add column if not exists data_note text`;
  await sql`
    create table if not exists units (
      id text primary key,
      property_id text not null references properties(id) on delete cascade,
      floor integer not null,
      number text not null,
      kind text not null,
      capacity integer not null default 1,
      size_sqm double precision,
      price double precision not null,
      period text not null,
      deposit double precision,
      bathroom text not null,
      facilities jsonb not null default '[]'::jsonb,
      note text,
      published boolean not null default true,
      availability_confirmed boolean not null default true,
      sort_order integer not null default 0
    )
  `;
  await sql`alter table units add column if not exists availability_confirmed boolean not null default true`;
  await sql`
    create table if not exists occupancies (
      id text primary key,
      unit_id text not null references units(id) on delete cascade,
      kind text not null,
      start_date text not null,
      end_date text not null,
      status text not null,
      tenant_name text,
      tenant_phone text,
      rent_amount double precision,
      deposit double precision,
      note text,
      created_at text
    )
  `;
  await sql`
    create table if not exists inquiries (
      id text primary key,
      property_id text not null references properties(id) on delete cascade,
      unit_id text,
      kind text not null,
      name text not null,
      phone text not null,
      message text not null,
      created_at text not null
    )
  `;
  await sql`
    create table if not exists availability_reports (
      id text primary key,
      property_id text not null references properties(id) on delete cascade,
      unit_id text,
      reason text not null,
      note text not null default '',
      created_at text not null,
      resolved boolean not null default false
    )
  `;
  await sql`create index if not exists units_property_idx on units (property_id)`;
  await sql`create index if not exists occupancies_unit_idx on occupancies (unit_id)`;

  const current = (await sql`select value from app_meta where key = 'dataset'`) as unknown as { value: string }[];
  if (current[0]?.value !== DATASET_VERSION) {
    await sql`delete from properties`;
    await sql`delete from app_meta where key = 'seeded'`;
    await seedDemo(sql);
    await sql`
      insert into app_meta (key, value) values ('dataset', ${DATASET_VERSION})
      on conflict (key) do update set value = excluded.value
    `;
  }
}

const DATASET_VERSION = "unimal-2026-12-31b";

function readySql(): Promise<{ sql: Sql }> {
  const sql = getSql();
  schemaReady ??= runSchema(sql).catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady.then(() => ({ sql }));
}

async function seedDemo(sql: Sql) {
  const seed = seedState();
  for (const [index, property] of seed.properties.entries()) {
    await upsertProperty(sql, property, index);
  }
}

async function upsertProperty(sql: Sql, property: Property, sortOrder: number) {
  const row = {
    id: property.id,
    slug: property.slug,
    name: property.name,
    type: property.type,
    owner_name: property.ownerName,
    owner_phone: property.ownerPhone,
    owner_verified: property.ownerVerified,
    gampong: property.gampong,
    district: property.district,
    city: property.city,
    address: property.address,
    lat: property.lat,
    lng: property.lng,
    gender_policy: property.genderPolicy,
    syariah_flags: property.syariahFlags,
    facilities: property.facilities,
    rules: property.rules,
    description: property.description,
    confirmed_at: property.confirmedAt,
    cap_gampong: property.capGampong ?? null,
    seasonal_note: property.seasonalNote ?? null,
    listing_kind: property.listingKind ?? "managed",
    source_urls: property.sourceUrls ?? [],
    data_note: property.dataNote ?? null,
    sort_order: sortOrder,
  };
  await sql`
    insert into properties (
      id, slug, name, type, owner_name, owner_phone, owner_verified, gampong, district, city, address,
      lat, lng, gender_policy, syariah_flags, facilities, rules, description, confirmed_at,
      cap_gampong, seasonal_note, listing_kind, source_urls, data_note, sort_order
    )
    select
      x.id, x.slug, x.name, x.type, x.owner_name, x.owner_phone, x.owner_verified, x.gampong, x.district,
      x.city, x.address, x.lat, x.lng, x.gender_policy, x.syariah_flags, x.facilities, x.rules,
      x.description, x.confirmed_at, x.cap_gampong, x.seasonal_note, x.listing_kind, x.source_urls,
      x.data_note, x.sort_order
    from jsonb_to_recordset(${JSON.stringify([row])}::jsonb) as x(
      id text, slug text, name text, type text, owner_name text, owner_phone text, owner_verified boolean,
      gampong text, district text, city text, address text, lat double precision, lng double precision,
      gender_policy text, syariah_flags jsonb, facilities jsonb, rules jsonb, description text,
      confirmed_at text, cap_gampong jsonb, seasonal_note text, listing_kind text, source_urls jsonb,
      data_note text, sort_order integer
    )
    on conflict (id) do update set
      slug = excluded.slug,
      name = excluded.name,
      type = excluded.type,
      owner_name = excluded.owner_name,
      owner_phone = excluded.owner_phone,
      owner_verified = excluded.owner_verified,
      gampong = excluded.gampong,
      district = excluded.district,
      city = excluded.city,
      address = excluded.address,
      lat = excluded.lat,
      lng = excluded.lng,
      gender_policy = excluded.gender_policy,
      syariah_flags = excluded.syariah_flags,
      facilities = excluded.facilities,
      rules = excluded.rules,
      description = excluded.description,
      confirmed_at = excluded.confirmed_at,
      cap_gampong = excluded.cap_gampong,
      seasonal_note = excluded.seasonal_note,
      listing_kind = excluded.listing_kind,
      source_urls = excluded.source_urls,
      data_note = excluded.data_note,
      sort_order = excluded.sort_order
  `;

  const unitIds = property.units.map((u) => u.id);
  await sql`
    delete from units
    where property_id = ${property.id}
      and id not in (select jsonb_array_elements_text(${JSON.stringify(unitIds)}::jsonb))
  `;
  if (property.units.length > 0) {
    const unitRows = property.units.map((u, index) => ({
      id: u.id,
      property_id: property.id,
      floor: u.floor,
      number: u.number,
      kind: u.kind,
      capacity: u.capacity,
      size_sqm: u.sizeSqm ?? null,
      price: u.price,
      period: u.period,
      deposit: u.deposit ?? null,
      bathroom: u.bathroom,
      facilities: u.facilities,
      note: u.note ?? null,
      published: u.published,
      availability_confirmed: u.availabilityConfirmed ?? true,
      sort_order: index,
    }));
    await sql`
      insert into units (
        id, property_id, floor, number, kind, capacity, size_sqm, price, period, deposit,
        bathroom, facilities, note, published, availability_confirmed, sort_order
      )
      select
        x.id, x.property_id, x.floor, x.number, x.kind, x.capacity, x.size_sqm, x.price, x.period,
        x.deposit, x.bathroom, x.facilities, x.note, x.published, x.availability_confirmed, x.sort_order
      from jsonb_to_recordset(${JSON.stringify(unitRows)}::jsonb) as x(
        id text, property_id text, floor integer, number text, kind text, capacity integer,
        size_sqm double precision, price double precision, period text, deposit double precision,
        bathroom text, facilities jsonb, note text, published boolean, availability_confirmed boolean,
        sort_order integer
      )
      on conflict (id) do update set
        property_id = excluded.property_id,
        floor = excluded.floor,
        number = excluded.number,
        kind = excluded.kind,
        capacity = excluded.capacity,
        size_sqm = excluded.size_sqm,
        price = excluded.price,
        period = excluded.period,
        deposit = excluded.deposit,
        bathroom = excluded.bathroom,
        facilities = excluded.facilities,
        note = excluded.note,
        published = excluded.published,
        availability_confirmed = excluded.availability_confirmed,
        sort_order = excluded.sort_order
    `;
  }

  const occIds = property.occupancies.map((o) => o.id);
  await sql`
    delete from occupancies
    where unit_id in (select id from units where property_id = ${property.id})
      and id not in (select jsonb_array_elements_text(${JSON.stringify(occIds)}::jsonb))
  `;
  if (property.occupancies.length > 0) {
    const occRows = property.occupancies.map((o) => ({
      id: o.id,
      unit_id: o.unitId,
      kind: o.kind,
      start_date: o.start,
      end_date: o.end,
      status: o.status,
      tenant_name: o.tenantName ?? null,
      tenant_phone: o.tenantPhone ?? null,
      rent_amount: o.rentAmount ?? null,
      deposit: o.deposit ?? null,
      note: o.note ?? null,
      created_at: o.createdAt ?? null,
    }));
    await sql`
      insert into occupancies (
        id, unit_id, kind, start_date, end_date, status, tenant_name, tenant_phone,
        rent_amount, deposit, note, created_at
      )
      select
        x.id, x.unit_id, x.kind, x.start_date, x.end_date, x.status, x.tenant_name, x.tenant_phone,
        x.rent_amount, x.deposit, x.note, x.created_at
      from jsonb_to_recordset(${JSON.stringify(occRows)}::jsonb) as x(
        id text, unit_id text, kind text, start_date text, end_date text, status text, tenant_name text,
        tenant_phone text, rent_amount double precision, deposit double precision, note text, created_at text
      )
      on conflict (id) do update set
        unit_id = excluded.unit_id,
        kind = excluded.kind,
        start_date = excluded.start_date,
        end_date = excluded.end_date,
        status = excluded.status,
        tenant_name = excluded.tenant_name,
        tenant_phone = excluded.tenant_phone,
        rent_amount = excluded.rent_amount,
        deposit = excluded.deposit,
        note = excluded.note,
        created_at = excluded.created_at
    `;
  }
}

interface PropertyRow {
  id: string;
  slug: string;
  name: string;
  type: Property["type"];
  owner_name: string;
  owner_phone: string;
  owner_verified: boolean;
  gampong: string;
  district: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  gender_policy: Property["genderPolicy"];
  syariah_flags: unknown;
  facilities: unknown;
  rules: unknown;
  description: string;
  confirmed_at: string;
  cap_gampong: unknown;
  seasonal_note: string | null;
  listing_kind: "managed" | "directory" | null;
  source_urls: unknown;
  data_note: string | null;
}

interface UnitRow {
  id: string;
  property_id: string;
  floor: number;
  number: string;
  kind: Unit["kind"];
  capacity: number;
  size_sqm: number | null;
  price: number;
  period: Unit["period"];
  deposit: number | null;
  bathroom: Unit["bathroom"];
  facilities: unknown;
  note: string | null;
  published: boolean;
  availability_confirmed: boolean;
}

interface OccupancyRow {
  id: string;
  unit_id: string;
  kind: Occupancy["kind"];
  start_date: string;
  end_date: string;
  status: Occupancy["status"];
  tenant_name: string | null;
  tenant_phone: string | null;
  rent_amount: number | null;
  deposit: number | null;
  note: string | null;
  created_at: string | null;
}

interface InquiryRow {
  id: string;
  property_id: string;
  unit_id: string | null;
  kind: Inquiry["kind"];
  name: string;
  phone: string;
  message: string;
  created_at: string;
}

interface ReportRow {
  id: string;
  property_id: string;
  unit_id: string | null;
  reason: string;
  note: string;
  created_at: string;
  resolved: boolean;
}

async function readState(sql: Sql, owner: boolean): Promise<AppState> {
  const propertyRows = (await sql`select * from properties order by sort_order asc, id asc`) as unknown as PropertyRow[];
  const unitRows = (await sql`select * from units order by sort_order asc, id asc`) as unknown as UnitRow[];
  const occRows = (await sql`select * from occupancies order by created_at asc nulls first, id asc`) as unknown as OccupancyRow[];

  const unitsByProperty = new Map<string, Unit[]>();
  for (const row of unitRows) {
    const unit: Unit = {
      id: row.id,
      propertyId: row.property_id,
      floor: row.floor,
      number: row.number,
      kind: row.kind,
      capacity: row.capacity,
      sizeSqm: row.size_sqm ?? undefined,
      price: row.price,
      period: row.period,
      deposit: row.deposit ?? undefined,
      bathroom: row.bathroom,
      facilities: textArray(row.facilities),
      note: row.note ?? undefined,
      published: row.published,
      availabilityConfirmed: row.availability_confirmed === false ? false : undefined,
    };
    const list = unitsByProperty.get(row.property_id);
    if (list) list.push(unit);
    else unitsByProperty.set(row.property_id, [unit]);
  }

  const unitOwner = new Map<string, string>();
  for (const row of unitRows) unitOwner.set(row.id, row.property_id);

  const occByProperty = new Map<string, Occupancy[]>();
  for (const row of occRows) {
    const propertyId = unitOwner.get(row.unit_id);
    if (!propertyId) continue;
    const occ: Occupancy = owner
      ? {
          id: row.id,
          unitId: row.unit_id,
          kind: row.kind,
          start: row.start_date,
          end: row.end_date,
          status: row.status,
          tenantName: row.tenant_name ?? undefined,
          tenantPhone: row.tenant_phone ?? undefined,
          rentAmount: row.rent_amount ?? undefined,
          deposit: row.deposit ?? undefined,
          note: row.note ?? undefined,
          createdAt: row.created_at ?? undefined,
        }
      : {
          id: row.id,
          unitId: row.unit_id,
          kind: row.kind,
          start: row.start_date,
          end: row.end_date,
          status: row.status,
        };
    const list = occByProperty.get(propertyId);
    if (list) list.push(occ);
    else occByProperty.set(propertyId, [occ]);
  }

  const properties: Property[] = propertyRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    ownerVerified: row.owner_verified,
    gampong: row.gampong,
    district: row.district,
    city: row.city,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    genderPolicy: row.gender_policy,
    syariahFlags: textArray(row.syariah_flags),
    facilities: textArray(row.facilities),
    rules: textArray(row.rules),
    description: row.description,
    confirmedAt: row.confirmed_at,
    capGampong: capGampong(row.cap_gampong),
    seasonalNote: row.seasonal_note ?? undefined,
    listingKind: row.listing_kind === "directory" ? "directory" : undefined,
    sourceUrls: textArray(row.source_urls),
    dataNote: row.data_note ?? undefined,
    units: unitsByProperty.get(row.id) ?? [],
    occupancies: occByProperty.get(row.id) ?? [],
  }));

  if (!owner) return { properties, inquiries: [], reports: [] };

  const inquiryRows = (await sql`select * from inquiries order by created_at desc, id desc`) as unknown as InquiryRow[];
  const reportRows = (await sql`select * from availability_reports order by created_at desc, id desc`) as unknown as ReportRow[];

  const inquiries: Inquiry[] = inquiryRows.map((row) => ({
    id: row.id,
    propertyId: row.property_id,
    unitId: row.unit_id ?? undefined,
    kind: row.kind,
    name: row.name,
    phone: row.phone,
    message: row.message,
    createdAt: row.created_at,
  }));
  const reports: AvailabilityReport[] = reportRows.map((row) => ({
    id: row.id,
    propertyId: row.property_id,
    unitId: row.unit_id ?? undefined,
    reason: row.reason,
    note: row.note,
    createdAt: row.created_at,
    resolved: row.resolved,
  }));

  return { properties, inquiries, reports };
}

export async function loadPublicState(): Promise<AppState> {
  const { sql } = await readySql();
  return readState(sql, false);
}

export async function loadOwnerState(): Promise<AppState> {
  const { sql } = await readySql();
  return readState(sql, true);
}

export async function createProperty(property: Property) {
  const { sql } = await readySql();
  const existing = (await sql`select coalesce(max(sort_order), -1) + 1 as next from properties`) as unknown as { next: number }[];
  await upsertProperty(sql, property, existing[0]?.next ?? 0);
}

export async function saveProperty(property: Property) {
  const { sql } = await readySql();
  const order = (await sql`select sort_order from properties where id = ${property.id}`) as unknown as { sort_order: number }[];
  await upsertProperty(sql, property, order[0]?.sort_order ?? 0);
}

export async function deleteProperty(id: string) {
  const { sql } = await readySql();
  await sql`delete from properties where id = ${id}`;
}

export async function insertInquiry(inquiry: Inquiry) {
  const { sql } = await readySql();
  await sql`
    insert into inquiries (id, property_id, unit_id, kind, name, phone, message, created_at)
    values (
      ${inquiry.id}, ${inquiry.propertyId}, ${inquiry.unitId ?? null}, ${inquiry.kind},
      ${inquiry.name}, ${inquiry.phone}, ${inquiry.message}, ${inquiry.createdAt}
    )
    on conflict (id) do nothing
  `;
}

export async function insertReport(report: AvailabilityReport) {
  const { sql } = await readySql();
  await sql`
    insert into availability_reports (id, property_id, unit_id, reason, note, created_at, resolved)
    values (
      ${report.id}, ${report.propertyId}, ${report.unitId ?? null}, ${report.reason},
      ${report.note}, ${report.createdAt}, ${report.resolved}
    )
    on conflict (id) do nothing
  `;
}

export async function markReportResolved(id: string) {
  const { sql } = await readySql();
  await sql`update availability_reports set resolved = true where id = ${id}`;
}

export async function resetDemoData(): Promise<AppState> {
  const { sql } = await readySql();
  await sql`delete from properties`;
  await sql`delete from availability_reports`;
  await sql`delete from inquiries`;
  await seedDemo(sql);
  return readState(sql, true);
}
