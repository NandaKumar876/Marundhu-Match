"use client";
import { useState, useRef, useEffect } from "react";
import { Volume2 } from "lucide-react";
import { request } from "@/lib/workspace";
export default function Recording({
  id,
  item,
  branch,
}: {
  id: string;
  item: string;
  branch?: string;
}) {
  const [language, choose] = useState("ta");
  const [clip, save] = useState("");
  const [heard, review] = useState(false);
  const [message, show] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = player.current;
    return () => el?.pause();
  }, []);
  async function preview(file?: File) {
    review(false);
    save("");
    show("");
    if (!file || file.size > 150000 || file.type !== "audio/mpeg") {
      show("Select an MP3 up to 150 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      review(false);
      save(String(reader.result).split(",")[1]);
    };
    reader.readAsDataURL(file);
  }
  async function approve() {
    try {
      await request("audio", "approve", {
        id,
        item,
        branch,
        language,
        clip,
        reviewed: heard,
      });
      save("");
      show("Approved for this version");
    } catch {
      show("Cannot approve. Check the file, access and existing recording.");
    }
  }
  async function listen(speed: number) {
    const el = player.current;
    if (!el) return;
    show("");
    el.pause();
    try {
      const data = await request<string>("audio", "listen", {
        id,
        item,
        language,
      });
      if (!el.isConnected || document.hidden || !navigator.onLine) return;
      el.src = "data:audio/mpeg;base64," + data;
      el.playbackRate = speed;
      await el.play();
      await request("access", "play", { id, item, event: crypto.randomUUID() });
    } catch {
      show(
        "Audio unavailable or activity could not be saved. Ask the pharmacist.",
      );
    }
  }
  return (
    <div className="my-3">
      <select
        aria-label="Recording language"
        className="p-3 border rounded-xl"
        value={language}
        onChange={(e) => {
          player.current?.pause();
          choose(e.target.value);
          review(false);
          show("");
        }}
      >
        <option value="ta">தமிழ்</option>
        <option value="en">English</option>
      </select>
      {branch ? (
        <>
          <input
            aria-label="Fictional MP3"
            type="file"
            accept="audio/mpeg"
            onChange={(e) => void preview(e.target.files?.[0])}
          />
          {clip && (
            <>
              <audio
                key={language + clip.slice(-30)}
                controls
                src={"data:audio/mpeg;base64," + clip}
                onEnded={() => review(true)}
              />
              <button type="button" disabled={!heard} onClick={approve}>
                I verified this language and all instructions · Approve
                recording
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <audio ref={player} className="max-w-full mx-auto" />
          <button type="button" onClick={() => listen(1)}>
            <Volume2 />
            Listen
          </button>
          <button type="button" onClick={() => listen(0.75)}>
            Slow
          </button>
          <button type="button" onClick={() => player.current?.pause()}>
            Stop
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
