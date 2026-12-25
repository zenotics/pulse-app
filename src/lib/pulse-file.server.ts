import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizePulse, type PulseData } from "@/lib/pulse-data";

const FILE = path.join(process.cwd(), "data", "pulse.json");

export async function readPulseFile(): Promise<PulseData | null> {
  try {
    const raw = await readFile(FILE, "utf8");
    return normalizePulse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function writePulseFile(input: unknown): Promise<void> {
  const data = normalizePulse(input);
  if (!data) throw new Error("Invalid Pulse data");
  const body = JSON.stringify(data);
  if (body.length > 2_000_000) throw new Error("Pulse data is too large");
  await mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, body);
  await rename(tmp, FILE);
}
