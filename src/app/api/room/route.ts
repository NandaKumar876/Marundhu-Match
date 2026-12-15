import { requiredPrompts } from "@/lib/prompts";
import { randomBytes, createHash } from "node:crypto";
import { networkInterfaces } from "node:os";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { approvedSchema } from "@/lib/validation";
import type { Plan, Event } from "@/lib/data";

type Room = {
  audio?: Record<string, string>;
  plan: Plan;
  owner: string;
  guest?: string;
  token?: string;
  until: number;
};
const state = globalThis as typeof globalThis & {
  demoRooms?: Map<string, Room>;
};
const rooms = (state.demoRooms ??= new Map<string, Room>());
const secret = () => randomBytes(32).toString("hex");
const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const event = z.object({
  id: z.uuid(),
  task: z.enum([
    "start",
    "packet",
    "quantity",
    "timing",
    "help",
    "complete",
    "scan",
    "offline_ready",
  ]),
  correct: z.boolean(),
  attempt: z.number().int().positive(),
  at: z.number().int(),
  revision: z.number().int(),
});
const fail = (status: number) =>
  NextResponse.json({ error: "Room unavailable" }, { status });
function reply(room: Room, key?: string, link?: string) {
  const r = NextResponse.json(
    { plan: room.plan, paired: !!room.guest, link },
    { headers: { "Cache-Control": "no-store" } },
  );
  if (key)
    r.cookies.set("mm-" + room.plan.id, key, {
      httpOnly: true,
      sameSite: "strict",
      path: "/api/room",
      maxAge: 86400,
    });
  return r;
}
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") return fail(404);
  if (
    req.headers.get("content-type") !== "application/json" ||
    new URL(req.headers.get("origin") || req.url).host !==
      req.headers.get("host")
  )
    return fail(403);
  try {
    const b = await req.json();
    for (const [id, r] of rooms)
      if (r.plan.expires <= Date.now()) rooms.delete(id);
    if (b.action === "open") {
      const p = approvedSchema.parse(b.plan);
      if (rooms.size >= 64 || rooms.has(p.id)) return fail(409);
      const key = secret(),
        token = secret();
      const room: Room = {
        plan: {
          ...p,
          events: [],
          started: 0,
          approved: true,
          revision: 0,
          simulated: "device",
          room: true,
        },
        owner: hash(key),
        token: hash(token),
        until: Date.now() + 600000,
      };
      const url = new URL("/patient", req.headers.get("origin") || req.url);
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        const entries = Object.entries(networkInterfaces()).sort(
          ([a], [b]) => Number(/wi-fi/i.test(b)) - Number(/wi-fi/i.test(a)),
        );
        const address = entries
          .flatMap(([, a]) => a || [])
          .find(
            (a) =>
              !a.internal &&
              a.family === "IPv4" &&
              /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
          );
        if (address) url.hostname = address.address;
      }
      rooms.set(p.id, room);
      url.hash = "room=" + p.id + "&ticket=" + token;
      return reply(room, key, url.href);
    }
    const room = rooms.get(b.id);
    if (!room) return fail(410);
    if (b.action === "join") {
      if (
        !room.token ||
        room.until <= Date.now() ||
        typeof b.ticket !== "string" ||
        room.token !== hash(b.ticket)
      )
        return fail(410);
      const key = secret();
      room.guest = hash(key);
      delete room.token;
      return reply(room, key);
    }
    const auth = hash(req.cookies.get("mm-" + b.id)?.value || "");
    const owner = auth === room.owner;
    if (!owner && auth !== room.guest) return fail(403);
    const p = room.plan;
    if (b.action === "audio" && owner) {
      const keys = requiredPrompts(p.packs);
      const clips: Record<string, string> = {};
      for (const k of keys)
        clips[k] = z
          .string()
          .min(12)
          .max(450000)
          .regex(/^[a-zA-Z0-9+/=]+$/)
          .parse(b.clips[k]);
      room.audio = clips;
      p.audioVersion = secret().slice(0, 12);
    }
    if (b.action === "download")
      return NextResponse.json(room.audio || {}, {
        headers: { "Cache-Control": "private, no-store" },
      });
    if (b.action === "reset" && owner) {
      p.events = [];
      p.revision = (p.revision || 0) + 1;
    }
    if (b.action === "clock" && owner)
      p.simulated = z
        .enum(["device", "morning", "afternoon", "night"])
        .parse(b.time);
    if (b.action === "sync") {
      const incoming: Event[] = z.array(event).max(500).parse(b.events);
      const seen = new Set(p.events.map((e) => e.id));
      for (const e of incoming)
        if (e.revision === p.revision && !seen.has(e.id)) {
          seen.add(e.id);
          p.events.push(e);
        }
      p.events.sort((a, b) => a.at - b.at);
    }
    return reply(room);
  } catch {
    return fail(400);
  }
}
