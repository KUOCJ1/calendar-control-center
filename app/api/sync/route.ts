import { NextResponse } from "next/server";
import { runCalendarSync } from "@/lib/sync";

export async function POST() {
  return NextResponse.json(await runCalendarSync());
}
