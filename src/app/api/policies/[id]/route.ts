import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updatePolicy } from "@/lib/store/policies";

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;

  const BodySchema = z
    .object({
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      workflowType: z
        .enum([
          "invoice_review",
          "employee_onboarding",
          "customer_handoff",
          "unknown",
          "all",
        ])
        .optional(),
      ruleText: z.string().min(1).optional(),
      severity: z.enum(["low", "medium", "high"]).optional(),
      enabled: z.boolean().optional(),
    })
    .partial();

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const updated = await updatePolicy(id, parsed.data);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ policy: updated });
}

