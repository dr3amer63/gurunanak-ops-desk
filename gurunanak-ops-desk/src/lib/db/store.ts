import fs from "fs";
import path from "path";
import { buildSeedStore } from "./seed-store";
import type { OpsStore } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "ops-store.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readStore(): OpsStore {
  ensureDir();
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  return JSON.parse(raw) as OpsStore;
}

export function writeStore(store: OpsStore) {
  ensureDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

export function resetStore(): OpsStore {
  const seed = buildSeedStore();
  writeStore(seed);
  return seed;
}

export function updateStore(mutator: (store: OpsStore) => OpsStore): OpsStore {
  const current = readStore();
  const next = mutator(current);
  writeStore(next);
  return next;
}
