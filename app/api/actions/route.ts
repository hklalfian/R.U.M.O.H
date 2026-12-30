import { NextResponse, type NextRequest } from "next/server";
import {
  createProperty,
  deleteProperty,
  insertInquiry,
  insertReport,
  markReportResolved,
  resetDemoData,
  saveProperty,
} from "@/lib/db";
import { isOwnerAuthorized } from "@/lib/owner-auth";
import type { AvailabilityReport, Inquiry, Property } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isProperty(value: unknown): value is Property {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<Property>;
  return (
    typeof p.id === "string" &&
    typeof p.slug === "string" &&
    typeof p.name === "string" &&
    Array.isArray(p.units) &&
    Array.isArray(p.occupancies)
  );
}

function isInquiry(value: unknown): value is Inquiry {
  if (!value || typeof value !== "object") return false;
  const i = value as Partial<Inquiry>;
  return typeof i.id === "string" && typeof i.propertyId === "string" && typeof i.message === "string";
}

function isReport(value: unknown): value is AvailabilityReport {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<AvailabilityReport>;
  return typeof r.id === "string" && typeof r.propertyId === "string" && typeof r.reason === "string";
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = body?.action;
    const ownerActions = new Set(["addProperty", "updateProperty", "removeProperty", "resolveReport", "reset"]);
    if (typeof action === "string" && ownerActions.has(action) && !isOwnerAuthorized(request)) {
      return NextResponse.json({ ok: false, needKey: true, error: "Kunci pemilik diperlukan." }, { status: 401 });
    }

    switch (action) {
      case "addProperty": {
        if (!isProperty(body.property)) return NextResponse.json({ ok: false, error: "Data properti tidak lengkap." }, { status: 400 });
        await createProperty(body.property);
        return NextResponse.json({ ok: true });
      }
      case "updateProperty": {
        if (!isProperty(body.property)) return NextResponse.json({ ok: false, error: "Data properti tidak lengkap." }, { status: 400 });
        await saveProperty(body.property);
        return NextResponse.json({ ok: true });
      }
      case "removeProperty": {
        if (typeof body.id !== "string") return NextResponse.json({ ok: false, error: "ID properti wajib diisi." }, { status: 400 });
        await deleteProperty(body.id);
        return NextResponse.json({ ok: true });
      }
      case "addInquiry": {
        if (!isInquiry(body.inquiry)) return NextResponse.json({ ok: false, error: "Data pesan tidak lengkap." }, { status: 400 });
        await insertInquiry(body.inquiry);
        return NextResponse.json({ ok: true });
      }
      case "addReport": {
        if (!isReport(body.report)) return NextResponse.json({ ok: false, error: "Data laporan tidak lengkap." }, { status: 400 });
        await insertReport(body.report);
        return NextResponse.json({ ok: true });
      }
      case "resolveReport": {
        if (typeof body.id !== "string") return NextResponse.json({ ok: false, error: "ID laporan wajib diisi." }, { status: 400 });
        await markReportResolved(body.id);
        return NextResponse.json({ ok: true });
      }
      case "reset": {
        await resetDemoData();
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ ok: false, error: "Aksi tidak dikenal." }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan perubahan.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
