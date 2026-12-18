import { db, type Plan } from "./data";
import { requiredPrompts } from "./prompts";
import { createClient } from "@/utils/supabase/client";
export async function prepareOffline(plan: Plan) {
  if (!plan.approved) throw Error("Plan not approved");
  await import("@zxing/browser");
  await cacheShell();
  await downloadAudio(plan);
}
export async function downloadAudio(plan: Plan) {
  if (plan.room && plan.audioVersion) {
    const response = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "download", id: plan.id }),
    });
    if (!response.ok) throw Error("Room expired");
    const clips = await response.json();
    for (const id of requiredPrompts(plan.packs)) {
      if (!clips[id]) throw Error("Audio unavailable");
      const bytes = Uint8Array.from(atob(clips[id]), (c) => c.charCodeAt(0));
      await db.audio.put({
        id,
        blob: new Blob([bytes], { type: "audio/mpeg" }),
      });
    }
    return;
  }
  for (const id of requiredPrompts(plan.packs)) {
    if (await db.audio.get(id)) continue;
    if (!plan.sessionId) throw Error("Approve all Tamil audio first");
    const { data, error } = await createClient()
      .storage.from("demo-audio")
      .download(plan.id + "/" + id + ".mp3");
    if (error || !data) throw Error("Approved audio missing");
    await db.audio.put({ id, blob: data });
  }
}
async function cacheShell() {
  if (!navigator.serviceWorker) throw Error("HTTPS required");
  const reg = await navigator.serviceWorker.ready;
  if (!reg.active) throw Error("Service worker not active");
  const assets = performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((u) => u.startsWith(location.origin + "/_next/static/"));
  await new Promise<void>((resolve, reject) => {
    const ch = new MessageChannel();
    const timer = setTimeout(() => reject(Error("Cache timed out")), 20000);
    ch.port1.onmessage = (e) => {
      clearTimeout(timer);
      if (e.data.ok) resolve();
      else reject(Error("Cache incomplete"));
    };
    reg.active!.postMessage({ type: "PREPARE", assets }, [ch.port2]);
  });
}

export async function shareAudio(plan: Plan) {
  const clips: Record<string, string> = {};
  for (const id of requiredPrompts(plan.packs)) {
    const cached = await db.audio.get(id);
    if (!cached) return false;
    clips[id] = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(cached.blob);
    });
  }
  const { roomCall } = await import("./room");
  await roomCall("audio", { id: plan.id, clips });
  return true;
}
