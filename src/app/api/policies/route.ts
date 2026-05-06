import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { addPolicy } from "@/lib/store/policies";
import { z } from "zod";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ policies: db.policies });
}

export async function POST(req: NextRequest) {
  const BodySchema = z.object({
    name: z.string().min(1),
    description: z.string().optional().default(""),
    workflowType: z
      .enum([
        "invoice_review",
        "employee_onboarding",
        "customer_handoff",
        "unknown",
        "all",
      ])
      .optional()
      .default("all"),
    ruleText: z.string().min(1),
    severity: z.enum(["low", "medium", "high"]).optional().default("low"),
    enabled: z.boolean().optional().default(true),
  });

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const policy = await addPolicy({
    name: parsed.data.name,
    description: parsed.data.description,
    workflowType: parsed.data.workflowType,
    ruleText: parsed.data.ruleText,
    severity: parsed.data.severity,
    enabled: parsed.data.enabled,
  });

  return NextResponse.json({ policy });
}

