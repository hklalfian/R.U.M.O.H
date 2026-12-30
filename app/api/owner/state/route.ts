import { NextResponse, type NextRequest } from "next/server";
import { loadOwnerState } from "@/lib/db";
import { isOwnerAuthorized } from "@/lib/owner-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isOwnerAuthorized(request)) {
    return NextResponse.json({ ok: false, needKey: true, error: "Kunci pemilik diperlukan." }, { status: 401 });
  }
  try {
    const state = await loadOwnerState();
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat data pemilik.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
