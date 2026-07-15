import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/dashboard-data";

export async function GET() {
  const data = await getDashboardData();
  return NextResponse.json({
    ok: true,
    mode: data.mode,
    accounts: data.googleAccounts,
    calendars: data.calendars
  });
}
