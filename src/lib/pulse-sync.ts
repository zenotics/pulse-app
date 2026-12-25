/**
 * Standalone Pulse storage adapter.
 * All personal data is persisted by pulse-data.ts in this browser's localStorage.
 * No server, account, Grok preview, or external database is required.
 */
import type { PulseData } from "@/lib/pulse-data";

export async function loadPulse(): Promise<PulseData | null> {
  return null;
}

export async function savePulse(_input: { data: PulseData }): Promise<{ ok: true }> {
  return { ok: true };
}
