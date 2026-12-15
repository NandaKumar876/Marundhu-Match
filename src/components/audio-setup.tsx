"use client";
import { shareAudio } from "@/lib/offline";
import { useState, useEffect } from "react";
import { db, type Plan } from "@/lib/data";
import { learningKey, prompts, requiredPrompts } from "@/lib/prompts";
import { authenticate } from "@/lib/adapter";
export default function AudioSetup({ plan }: { plan: Plan }) {
  const [clips, setClips] = useState<{ id: string; blob: Blob; url: string }[]>(
    [],
  );
  const [status, setStatus] = useState("Approved audio not yet checked");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const check = async () => {
      const ids = requiredPrompts(plan.packs);
      const cached = await db.audio.bulkGet(ids);
      const tamil = window.speechSynthesis
        ?.getVoices()
        .some((v) => v.lang.startsWith("ta"));
      setStatus(
        cached.filter(Boolean).length +
          " / " +
          ids.length +
          " clips cached. " +
          (tamil
            ? "Tamil browser voice available."
            : "No Tamil browser voice detected."),
      );
    };
    void check();
  }, [plan.id, plan.approved]);
  async function generate() {
    setBusy(true);
    setStatus("Preparing fixed Tamil prompts...");
    try {
      const next = [];
      for (const id of requiredPrompts(plan.packs)) {
        let blob = (await db.audio.get(id))?.blob;
        if (!blob) {
          const r = await fetch("/api/voice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: id }),
          });
          if (!r.ok)
            throw Error(
              "Voice unavailable. Installed Tamil browser voice or visual guidance remains available.",
            );
          blob = await r.blob();
        }
        next.push({ id, blob, url: URL.createObjectURL(blob) });
      }
      clips.forEach((c) => URL.revokeObjectURL(c.url));
      setClips(next);
      setStatus("Listen to each prompt, then approve the complete set.");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function approve() {
    setBusy(true);
    try {
      const client = plan.sessionId ? await authenticate() : null;
      for (const c of clips) {
        await db.audio.put({ id: c.id, blob: c.blob });
        if (client) {
          const { error } = await client.storage
            .from("demo-audio")
            .upload(plan.id + "/" + c.id + ".mp3", c.blob, {
              upsert: true,
              contentType: "audio/mpeg",
            });
          if (error) throw error;
        }
      }
      if (plan.room) await shareAudio(plan);
      setStatus(
        "Audio approved and cached" +
          (client
            ? " in private cloud storage."
            : plan.room
              ? " and shared with this room."
              : " on this browser."),
      );
    } catch {
      setStatus(
        "Local audio saved; cloud upload failed. Check storage migration.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <button disabled={!plan.approved || busy} onClick={generate}>
        Generate / preview required Tamil audio
      </button>
      <p>{status}</p>
      {clips.map((c) => (
        <div key={c.id}>
          <label>
            <strong>
              {plan.packs.find((p) => learningKey(p) === c.id)?.name || c.id}
            </strong>
            <p lang="ta">{prompts[c.id]}</p>
            <audio controls src={c.url} />
          </label>
        </div>
      ))}
      {!!clips.length && (
        <button disabled={busy} onClick={approve}>
          I previewed and approve this complete prompt set
        </button>
      )}
    </section>
  );
}
