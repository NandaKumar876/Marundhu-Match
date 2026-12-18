"use client";
import { useState, useEffect } from "react";
import { db, cancelAudio, prompts, narrate } from "@/lib/data";
import { learningKey } from "@/lib/prompts";
import { approvedSchema } from "@/lib/validation";
export default function Phone() {
  const [stage, set] = useState("language");
  const [digits, type] = useState("");
  const [ta, tamil] = useState(false);
  const [attempts, count] = useState(0);
  const [screen, show] = useState("1 தமிழ் · 2 English");
  const [last, remember] = useState("");
  const [help, record] = useState(0);
  const [busy, lock] = useState(false);
  useEffect(() => () => cancelAudio(), []);
  function announce(text: string, language = ta) {
    show(text);
    cancelAudio();
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.startsWith(language ? "ta" : "en"));
    if (voice) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.85;
      speechSynthesis.speak(u);
    }
  }
  const menu = ta
    ? "1 வழிமுறைகள் · 2 அடையாளம் · 3 மீண்டும் · 4 உதவி · 5 மொழி · 0 பட்டியல்"
    : "1 Instructions · 2 Identify · 3 Repeat · 4 Help · 5 Language · 0 Menu";
  async function press(key: string) {
    if (stage === "locked") return;
    if (stage === "language") {
      if (key !== "1" && key !== "2") return;
      tamil(key === "1");
      set("code");
      announce(
        key === "1" ? "அணுகல் எண்" : "Enter training access code",
        key === "1",
      );
      return;
    }
    if (stage === "code" || stage === "pin") {
      if (key === "*") {
        type("");
        return;
      }
      if (key === "#") return;
      const input = digits + key;
      if (input.length < 4) {
        type(input);
        return;
      }
      type("");
      if (input !== (stage === "code" ? "2468" : "1357")) {
        count(attempts + 1);
        if (attempts >= 2) {
          set("locked");
          announce(ta ? "அழைப்பு முடிந்தது" : "Too many attempts. Call ended.");
          return;
        }
        announce(ta ? "மீண்டும் முயற்சிக்கவும்" : "Try again · " + stage);
        return;
      }
      if (stage === "code") {
        set("pin");
        announce(ta ? "ரகசிய எண்" : "Enter training PIN");
      } else {
        set("menu");
        announce(menu);
      }
      return;
    }
    if (key === "5") {
      set("language");
      remember("");
      announce("1 தமிழ் · 2 English");
      return;
    }
    if (key === "4") {
      record(help + 1);
      announce(
        ta
          ? "பயிற்சி உதவி கோரப்பட்டது"
          : "Simulated help request saved. Ask your pharmacist.",
      );
      return;
    }
    const choice = key === "3" ? last : key;
    if (!["1", "2"].includes(choice)) {
      announce(menu);
      return;
    }
    lock(true);
    try {
      const plan = (await db.state.get("active"))?.plan;
      if (!plan?.approved || !approvedSchema.safeParse(plan).success) {
        announce(
          ta
            ? "மருந்தாளரிடம் கேளுங்கள்"
            : "No approved local sample. Ask staff.",
        );
        return;
      }
      remember(choice);
      if (ta && choice === "1") {
        const keys = plan.packs.map(learningKey);
        show(keys.map((k) => prompts[k]).join(" "));
        void narrate(keys);
      } else
        announce(
          plan.packs
            .map((p) =>
              choice === "2"
                ? ta
                  ? p.shape === "triangle"
                    ? "முக்கோணம்"
                    : "வட்டம்"
                  : p.name + " " + p.shape
                : "Practice only. " +
                  p.name +
                  ", " +
                  p.shape +
                  ", " +
                  p.quantity +
                  " whole tablet(s) every " +
                  p.time +
                  " for " +
                  p.days +
                  " day(s).",
            )
            .join(". "),
        );
    } catch {
      announce("Training unavailable");
    } finally {
      lock(false);
    }
  }
  return (
    <main className="mx-auto max-w-md p-6">
      <a className="underline" href="/">
        Marundhu Match
      </a>
      <h1 className="my-5">Marundhu Voice</h1>
      <p>
        Keypad simulation · No calls placed.{" "}
        <a className="underline" href="/pharmacist">
          Approve a fictional sample
        </a>{" "}
        in this browser first. Voice availability depends on the device.
      </p>
      <p>Code 2468 · PIN 1357 · * clears input</p>
      <section className="rounded-[36px] bg-[#123B4A] p-6 mt-4">
        <div
          role="status"
          lang={ta ? "ta" : "en"}
          className="rounded-xl bg-teal-50 p-5 min-h-32"
        >
          {screen}
          <br />
          {"●".repeat(digits.length)}
        </div>
        <div className="grid grid-cols-3 gap-3 my-5">
          {"123456789*0#".split("").map((k) => (
            <button
              key={k}
              disabled={busy || stage === "locked"}
              onClick={() => press(k)}
            >
              <strong className="text-xl">{k}</strong>
            </button>
          ))}
        </div>
        <button className="w-full" onClick={() => location.reload()}>
          End simulation
        </button>
      </section>
      <p>Simulated requests this call · {help}</p>
    </main>
  );
}
