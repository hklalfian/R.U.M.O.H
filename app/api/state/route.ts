import { NextResponse } from "next/server";
import { loadPublicState } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await loadPublicState();
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat data.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
