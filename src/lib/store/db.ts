import { promises as fs } from "node:fs";
import path from "node:path";
import { ActionLog, Policy, Settings, Workflow } from "@/lib/types";
import { demoPolicies, demoSettings, demoWorkflows } from "@/lib/mock-data";

export type DbShape = {
  workflows: Workflow[];
  policies: Policy[];
  actionLogs: ActionLog[];
  settings: Settings;
};

const DEFAULT_DB: DbShape = {
  workflows: demoWorkflows,
  policies: demoPolicies,
  actionLogs: [],
  settings: demoSettings,
};

function getDbFilePath() {
  // Keep it deterministic and writable in local dev.
  return path.join(process.cwd(), "data", "db.json");
}

async function ensureDbDir() {
  const dbPath = getDbFilePath();
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
}

async function writeDbFile(next: DbShape) {
  await ensureDbDir();
  const dbPath = getDbFilePath();
  await fs.writeFile(dbPath, JSON.stringify(next, null, 2), "utf8");
}

let writeChain: Promise<void> = Promise.resolve();

async function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = writeChain;
  let release!: () => void;
  writeChain = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function readDb(): Promise<DbShape> {
  await ensureDbDir();
  const dbPath = getDbFilePath();
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<DbShape>;
    const workflows = parsed.workflows ?? DEFAULT_DB.workflows;
    const actionLogs = parsed.actionLogs ?? DEFAULT_DB.actionLogs;

    // Lightweight migrations: merge in any new default policies/settings keys.
    const policies = mergeById(parsed.policies ?? [], DEFAULT_DB.policies);
    const settings = {
      ...DEFAULT_DB.settings,
      ...(parsed.settings ?? {}),
      defaultTimeSavedMinutes: {
        ...DEFAULT_DB.settings.defaultTimeSavedMinutes,
        ...(parsed.settings?.defaultTimeSavedMinutes ?? {}),
      },
    };

    return { workflows, policies, actionLogs, settings };
  } catch (err: unknown) {
    if (isNodeErrnoException(err) && err.code === "ENOENT") {
      // Important: do not call writeDb() here because readDb() can be invoked
      // from within updateDb()'s write lock.
      await writeDbFile(DEFAULT_DB);
      return DEFAULT_DB;
    }
    throw err;
  }
}

export async function writeDb(next: DbShape): Promise<void> {
  await withWriteLock(async () => {
    await writeDbFile(next);
  });
}

export async function updateDb(
  updater: (db: DbShape) => DbShape | Promise<DbShape>,
): Promise<DbShape> {
  return await withWriteLock(async () => {
    const current = await readDb();
    const next = await updater(current);
    // We're already inside the write lock, so write directly.
    await writeDbFile(next);
    return next;
  });
}

function isNodeErrnoException(err: unknown): err is NodeJS.ErrnoException {
  return typeof err === "object" && err !== null && "code" in err;
}

function mergeById<T extends { id: string }>(current: T[], defaults: T[]): T[] {
  const map = new Map<string, T>();
  for (const d of defaults) map.set(d.id, d);
  for (const c of current) map.set(c.id, { ...map.get(c.id), ...c } as T);
  // Keep stable ordering: current first, then missing defaults.
  const ordered: T[] = [];
  const seen = new Set<string>();
  for (const c of current) {
    const v = map.get(c.id);
    if (v && !seen.has(c.id)) {
      ordered.push(v);
      seen.add(c.id);
    }
  }
  for (const d of defaults) {
    if (!seen.has(d.id)) {
      ordered.push(map.get(d.id)!);
      seen.add(d.id);
    }
  }
  return ordered;
}

