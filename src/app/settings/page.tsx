import { readDb } from "@/lib/store/db";
import { SettingsClient } from "@/components/settings-client";

export default async function SettingsPage() {
  const db = await readDb();
  const s = db.settings;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h1>
        <p className="max-w-3xl text-sm text-slate-600">
          Keep this simple for the demo. These settings power savings calculations and default workflow time estimates.
        </p>
      </div>

      <SettingsClient initialSettings={s} />
    </div>
  );
}

