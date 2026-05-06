import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { updateSettings } from "@/lib/store/settings";
import { z } from "zod";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ settings: db.settings });
}

export async function POST(req: NextRequest) {
  const BodySchema = z
    .object({
      hourlyRate: z.number().positive().optional(),
      currency: z.enum(["CAD", "USD"]).optional(),
      defaultTimeSavedMinutes: z
        .object({
          invoice_review: z.number().nonnegative().optional(),
          employee_onboarding: z.number().nonnegative().optional(),
          customer_handoff: z.number().nonnegative().optional(),
        })
        .optional(),
      demoMode: z.boolean().optional(),
    })
    .partial();

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const next = await updateSettings(parsed.data);
  return NextResponse.json({ settings: next });
}

