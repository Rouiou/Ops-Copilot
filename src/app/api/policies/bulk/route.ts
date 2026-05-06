import { NextRequest, NextResponse } from "next/server";
import { updateDb } from "@/lib/store/db";

export async function DELETE(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { ids?: unknown }
    | null;
  const ids = Array.isArray(body?.ids)
    ? body!.ids.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "No ids provided" }, { status: 400 });
  }

  const idSet = new Set(ids);
  let deletedPolicies = 0;

  await updateDb((db) => {
    const policies = db.policies.filter((p) => {
      const del = idSet.has(p.id);
      if (del) deletedPolicies += 1;
      return !del;
    });
    return { ...db, policies };
  });

  return NextResponse.json({ deletedPolicies });
}

