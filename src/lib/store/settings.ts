import { Settings } from "@/lib/types";
import { updateDb } from "@/lib/store/db";

export async function updateSettings(
  patch: Omit<Partial<Settings>, "defaultTimeSavedMinutes"> & {
    defaultTimeSavedMinutes?: Partial<Settings["defaultTimeSavedMinutes"]>;
  },
) {
  let updated!: Settings;
  await updateDb((db) => {
    updated = {
      ...db.settings,
      ...patch,
      defaultTimeSavedMinutes: {
        ...db.settings.defaultTimeSavedMinutes,
        ...(patch.defaultTimeSavedMinutes ?? {}),
      },
    };
    return { ...db, settings: updated };
  });
  return updated;
}

