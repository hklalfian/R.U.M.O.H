import { NextResponse } from "next/server";
import { loadOwnerState } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await loadOwnerState();
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat data pemilik.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
