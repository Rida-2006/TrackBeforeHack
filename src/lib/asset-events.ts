import { z } from "zod";
import { readRegistry } from "./asset-registry";

export const eventKinds = ["Security logs", "System metrics", "Application health"] as const;
export const severities = ["Info", "Low", "Medium", "High", "Critical"] as const;
export const healthStates = ["Healthy", "Degraded", "Down"] as const;

const base = z.object({
  assetId: z.string().min(1, "Select a registered asset."),
  recordedAt: z.iso.datetime(),
  id: z.string().min(1),
});
const measurement = z.union([z.number(), z.string().trim().min(1).pipe(z.coerce.number())]);
const percent = measurement.pipe(z.number().min(0).max(100));
const eventSchema = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("Security logs"),
    severity: z.enum(severities),
    message: z.string().trim().min(1, "Enter a security log message.").max(500),
  }),
  base.extend({
    kind: z.literal("System metrics"),
    cpu: percent,
    memory: percent,
    disk: percent,
  }),
  base.extend({
    kind: z.literal("Application health"),
    status: z.enum(healthStates),
    latencyMs: z.preprocess(
      (value) => (value === "" ? undefined : value),
      measurement.pipe(z.number().int().nonnegative()).optional(),
    ),
  }),
]);

export type AssetEvent = z.output<typeof eventSchema>;
const key = "trackbeforehack.asset-events";
const eventList = z.array(eventSchema);

export function readEvents(storage: Storage): AssetEvent[] {
  const raw = storage.getItem(key);
  return raw === null ? [] : eventList.parse(JSON.parse(raw));
}

export function recordEvent(storage: Storage, fields: Record<string, FormDataEntryValue>) {
  const event = eventSchema.parse({
    ...fields,
    recordedAt: new Date().toISOString(),
    id: Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
      part.toString(16).padStart(8, "0"),
    ).join(""),
  });
  if (!readRegistry(storage).some(({ id }) => id === event.assetId)) {
    throw new Error("Select a registered asset.");
  }
  const events = [event, ...readEvents(storage)];
  storage.setItem(key, JSON.stringify(events));
  return events;
}
