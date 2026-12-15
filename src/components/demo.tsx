"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Camera,
  Volume2,
  House,
  HelpCircle,
  RotateCcw,
  Check,
  Maximize,
  Activity,
  ShieldCheck,
  Play,
  LayoutDashboard,
  ScanLine,
  Pill,
} from "lucide-react";
import { uuid, roomCall } from "@/lib/room";
import QRCode from "qrcode";
import AudioSetup from "./audio-setup";
import { learningKey } from "@/lib/prompts";
import { prepareOffline, downloadAudio, shareAudio } from "@/lib/offline";
import { cancelAudio, narrate } from "@/lib/data";
import {
  authenticate,
  configured,
  loadSession,
  queueEvent,
  subscribe,
  flush,
} from "@/lib/adapter";
import { approvedSchema } from "@/lib/validation";
import { db, sample, speak, prompts, type Plan, type Pack } from "@/lib/data";
function Shape({ kind }: { kind: string }) {
  return (
    <svg viewBox="0 0 80 80" className="shape" aria-label={kind}>
      {kind === "circle" ? (
        <circle cx="40" cy="40" r="31" fill="#EA820C" />
      ) : (
        <path d="M40 7 76 70H4Z" fill="#2563EB" />
      )}
    </svg>
  );
}
function Time({ value }: { value: string }) {
  return (
    <svg viewBox="0 0 100 80" className="time" aria-label={value}>
      {value === "night" ? (
        <path d="M65 10A30 30 0 1 0 86 55 30 30 0 0 1 65 10" fill="#5167a7" />
      ) : (
        <>
          <g stroke="#edaa32" strokeWidth="4">
            <path d="M50 3v10M12 35h12M76 35h12M21 9l9 10M79 9 70 19" />
          </g>
          <circle cx="50" cy="39" r="23" fill="#ffc65b" />
          {value === "morning" && (
            <>
              <path d="M9 46H91V77H9" fill="#e9f7f1" />
              <path d="M7 47h86M25 59h50" stroke="#0f766e" strokeWidth="4" />
            </>
          )}
        </>
      )}
    </svg>
  );
}
function Tablets({ n }: { n: number }) {
  return (
    <span className="tablets">
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 50 70" className="tablet">
          <rect
            x="8"
            y="5"
            width="34"
            height="60"
            rx="17"
            fill="#fff"
            stroke="#96aaa7"
            strokeWidth="2"
          />
          <path d="M10 35h30" stroke="#a9bcb9" strokeWidth="2" />
        </svg>
      ))}
    </span>
  );
}
function Packet({ pack, qr = false }: { pack: Pack; qr?: boolean }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    QRCode.toDataURL(pack.id, {
      width: 300,
      margin: 4,
      errorCorrectionLevel: "M",
    }).then(setUrl);
  }, [pack.id]);
  return (
    <div className="packet">
      <div className="foil">
        <Shape kind={pack.shape} />
        <div className="cavities">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
      {qr && url && (
        <img className="qr" src={url} alt="Virtual packet QR code" />
      )}
    </div>
  );
}
export default function Demo({ mode }: { mode: string }) {
  const [plan, setPlan] = useState<Plan>();
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [scan, setScan] = useState(false);
  const [reading, setReading] = useState<number | null>(null);
  const readingRun = useRef(0);
  function playPlan(items: Pack[], single?: number) {
    const run = ++readingRun.current;
    setFeedback("");
    setScan(false);
    void narrate(items.map(learningKey), (i) =>
      setReading(single ?? i),
    ).finally(() => {
      if (run === readingRun.current) setReading(null);
    });
  }
  const [notice, setNotice] = useState("");
  const [split, setSplit] = useState(false);
  const [rotation, setRotation] = useState(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const patient = mode === "patient" || mode === "rehearsal";
  const [preview, setPreview] = useState("");
  const [demoConsent, setDemoConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [sourceMode, setSourceMode] = useState("Built-in sample mode");
  const [connection, setConnection] = useState(
    "Local demo - same-browser tabs only",
  );
  const [pairLink, setPairLink] = useState("");
  const [pairQR, setPairQR] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [responding, setResponding] = useState(false);
  const generation = useRef(0);
  const current = useRef<Plan | undefined>(undefined);
  function save(p: Plan) {
    current.current = p;
    setPlan(p);
    void db.state.put({ id: "active", plan: p });
    channel.current?.postMessage(p);
  }
  useEffect(() => {
    let alive = true;
    channel.current = new BroadcastChannel("marundhu");
    channel.current.onmessage = (e) => {
      current.current = e.data;
      setPlan(e.data);
    };
    (async () => {
      const token = new URLSearchParams(location.hash.slice(1)).get("pair");
      const params = new URLSearchParams(location.hash.slice(1));
      const cached = await db.state.get("active");
      if (!alive) return;
      if (params.has("room")) {
        try {
          const result = await roomCall("join", {
            id: params.get("room"),
            ticket: params.get("ticket"),
          });
          history.replaceState(null, "", "/patient");
          if (alive) save(result.plan);
        } catch {
          if (alive) setPlan({ ...sample(), approved: false });
        }
        return;
      }
      if (token) {
        try {
          await authenticate();
          const r = await fetch("/api/pair", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          });
          const result = await r.json();
          if (!r.ok) throw Error(result.error);
          history.replaceState(null, "", "/patient");
          const p = await loadSession(result.sessionId);
          if (alive) save(p);
        } catch {
          if (alive) {
            setPlan({ ...sample(), approved: false });
            setConnection("Pairing failed");
            speak("help");
          }
        }
        return;
      }
      if (alive) save(cached?.plan || { ...sample(), approved: false });
      if (configured && navigator.onLine && cached?.plan.sessionId) {
        try {
          await authenticate();
          if (cached?.plan.sessionId) {
            const p = await loadSession(cached.plan.sessionId);
            if (alive && current.current?.id === p.id) save(p);
          }
        } catch {
          setConnection("Local fallback - cloud unavailable");
        }
      }
    })();
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      alive = false;
      cancelAudio();
      channel.current?.close();
    };
  }, []);
  useEffect(() => {
    if (!plan?.sessionId || !configured) return;
    const id = plan.sessionId;
    let alive = true;
    async function refresh() {
      try {
        await flush();
        const p = await loadSession(id);
        if (
          alive &&
          current.current?.sessionId === id &&
          (current.current.revision || 0) <= (p.revision || 0)
        )
          save(p);
      } catch {
        setConnection(
          navigator.onLine ? "Cloud unavailable" : "Offline - queued events",
        );
      }
    }
    const stop = subscribe(id, () => void refresh(), setConnection);
    const online = () => void refresh();
    window.addEventListener("online", online);
    const timer = setInterval(() => {
      if (navigator.onLine) void refresh();
    }, 15000);
    return () => {
      alive = false;
      stop();
      clearInterval(timer);
      window.removeEventListener("online", online);
    };
  }, [plan?.sessionId]);
  useEffect(() => {
    generation.current++;
    cancelAudio();
    lock.current = false;
    setResponding(false);
    setStep(0);
    setTarget(0);
    setReading(null);
    setAttempt(0);
    setFeedback("");
    setScan(false);
  }, [plan?.id, plan?.revision]);
  function record(task: string, correct: boolean) {
    const p = current.current;
    if (!p) return;
    const ev = {
      id: uuid(),
      task,
      correct,
      attempt: attempt + 1,
      at: Date.now(),
      revision: p.revision || 0,
    };
    save({ ...p, events: [...p.events, ev] });
    void queueEvent(p, ev).catch(() =>
      setConnection("Offline - queued events"),
    );
  }
  async function upload(file: File) {
    if (
      !demoConsent ||
      !["image/png", "image/jpeg"].includes(file.type) ||
      file.size > 4000000
    ) {
      setNotice("Confirm fictional material and use a PNG/JPEG under 4 MB");
      return;
    }
    if (extracting || busy) return;
    setExtracting(true);
    setNotice("");
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setPreview(url);
      save({ ...sample(), packs: [] });
      setSourceMode("Uploaded image - extraction pending");
      const r = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          demo: true,
          image: url.split(",")[1],
          mime: file.type,
        }),
      });
      const data = await r
        .json()
        .catch(() => ({ error: "The server could not read this upload." }));
      if (!r.ok || !Array.isArray(data.medicines)) throw Error(data.error);
      const p = sample();
      p.packs = data.medicines
        .sort(
          (
            a: Pack & { fictional_name: string },
            b: Pack & { fictional_name: string },
          ) => a.fictional_name.localeCompare(b.fictional_name),
        )
        .map(
          (
            m: {
              fictional_name: string;
              quantity: number | null;
              time_slot: string | null;
              duration_days: number | null;
              source_line: string;
              missing_fields: string[];
              requires_review: boolean;
            },
            i: number,
          ) => ({
            id: uuid(),
            name: m.fictional_name,
            shape: m.fictional_name === "Demo Beta" ? "triangle" : "circle",
            quantity: m.quantity || 0,
            time: m.time_slot || "",
            days: m.duration_days || 0,
            source: m.source_line,
            missing: m.missing_fields,
            reviewRequired: m.requires_review,
            reviewed: false,
          }),
        );
      save(p);
      setSourceMode(
        data.mode === "fixture"
          ? "Verified MM-001 sample match / manual review"
          : "Gemini extraction / review required",
      );
      if (data.mode === "fixture")
        setNotice(
          data.reason +
            " The file exactly matches the built-in MM-001 reference. Check the sample values against your image.",
        );
    } catch (e) {
      const draft = sample();
      draft.packs = draft.packs.map((p) => ({
        ...p,
        quantity: 0,
        time: "",
        days: 0,
        reviewed: false,
      }));
      save(draft);
      setSourceMode("Manual entry / no AI results");
      setNotice(
        ((e as Error).message || "Upload unavailable.") +
          " Enter only the fictional rows shown in the image. Remove any absent row. Leave missing instructions blank.",
      );
    } finally {
      setExtracting(false);
    }
  }
  useEffect(() => {
    if (
      patient &&
      plan?.approved &&
      (plan.audioVersion || plan.sessionId) &&
      navigator.onLine
    )
      void downloadAudio(plan).catch(() => {});
  }, [patient, plan?.id, plan?.approved, plan?.audioVersion]);
  async function openRoom() {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const { plan: shared, link } = await roomCall("open", {
        plan: { ...plan, id: uuid() },
      });
      save(shared);
      void shareAudio(shared).catch(() =>
        setNotice("Could not share audio. Try approving the clips again."),
      );
      setPairLink(link);
      revealActions();
      setPairQR(await QRCode.toDataURL(link, { width: 320, margin: 4 }));
      setNotice("");
    } catch {
      setNotice("Wi-Fi pairing unavailable. Use patient view in another tab.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!plan?.room) return;
    let live = true,
      running = false;
    const id = plan.id;
    async function sync() {
      const local = current.current;
      if (!local || local.id !== id || running) return;
      running = true;
      try {
        const r = await roomCall("sync", {
          id,
          events: local.events.slice(-500),
        });
        const latest = current.current;
        if (
          !live ||
          latest?.id !== id ||
          (latest.revision || 0) > (r.plan.revision || 0)
        )
          return;
        if (r.plan.revision === latest.revision) {
          const seen = new Set(r.plan.events.map((e) => e.id));
          r.plan.events.push(...latest.events.filter((e) => !seen.has(e.id)));
        }
        if (JSON.stringify(r.plan) !== JSON.stringify(latest)) save(r.plan);
        if (r.paired) setPairLink("");
        setConnection(
          r.paired ? "Wi-Fi demo / paired" : "Wi-Fi demo / waiting for phone",
        );
      } catch (e) {
        if (live)
          setConnection(
            ["403", "410"].includes((e as Error).message)
              ? "Room ended / pair again"
              : "Wi-Fi offline / retrying",
          );
      } finally {
        running = false;
      }
    }
    void sync();
    const timer = setInterval(sync, 1200);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [plan?.room, plan?.id]);
  useEffect(() => {
    if (!plan?.approved) {
      setPairLink("");
      setPairQR("");
      setConnection("Local demo / same browser");
    }
  }, [plan?.id]);
  async function clock(time: string) {
    if (!plan) return;
    try {
      if (plan.room) {
        save((await roomCall("clock", { id: plan.id, time })).plan);
        return;
      }
      if (plan.sessionId) {
        const c = await authenticate();
        const { error } = await c
          .from("plans")
          .update({ snapshot: { ...plan, events: [], simulated: time } })
          .eq("id", plan.id);
        if (error) throw error;
      }
      save({ ...plan, simulated: time });
    } catch {
      setNotice("Could not update the simulated clock.");
    }
  }
  function revealActions() {
    requestAnimationFrame(() =>
      document
        .querySelector(".actions")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  async function activate() {
    if (!plan || !approvedSchema.safeParse(plan).success) return;
    setBusy(true);
    try {
      if (configured) {
        await authenticate();
        const r = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(plan),
        });
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        save(data.plan);
        const link = location.origin + "/patient#pair=" + data.token;
        setPairLink(link);
        revealActions();
        setPairQR(await QRCode.toDataURL(link, { width: 300, margin: 4 }));
        setConnection("Cloud connected");
      } else {
        save({ ...plan, approved: true });
        revealActions();
      }
    } catch (e) {
      setNotice(
        (e as Error).message + " Use local approval for a same-browser demo.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function reset() {
    if (!plan) return;
    if (plan.room) {
      try {
        save((await roomCall("reset", { id: plan.id })).plan);
      } catch {
        setNotice("Reconnect to reset the Wi-Fi session.");
      }
      return;
    }
    if (plan.sessionId) {
      const c = await authenticate();
      const { error } = await c.rpc("reset_rehearsal", { sid: plan.sessionId });
      if (error) {
        setNotice("Reset failed; reconnect and retry");
        return;
      }
      save(await loadSession(plan.sessionId));
    } else
      save({
        ...plan,
        events: [],
        revision: (plan.revision || 0) + 1,
        started: 0,
      });
  }
  const pack = plan?.packs[target] || plan?.packs[0];
  async function answer(value: string | number) {
    if (
      !pack ||
      !plan?.approved ||
      plan.expires < Date.now() ||
      lock.current ||
      step < 1 ||
      step > 3
    )
      return;
    lock.current = true;
    setResponding(true);
    setScan(false);
    const gen = generation.current;
    const correct =
      step === 1
        ? value === pack.id
        : step === 2
          ? value === pack.quantity
          : value === pack.time;
    record(["", "packet", "quantity", "timing"][step], correct);
    setFeedback(correct ? "correct" : "retry");
    await speak(correct ? "correct" : "retry");
    if (gen !== generation.current) return;
    if (correct) {
      setAttempt(0);
      setFeedback("");
      if (step === 3) {
        record("complete", true);
        setStep(4);
        await speak("complete");
      } else {
        setStep(step + 1);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        if (gen === generation.current)
          void speak(step === 1 ? "quantity" : "time");
      }
    } else {
      setAttempt(attempt + 1);
      navigator.vibrate?.(120);
      if (attempt === 1) {
        record("help", false);
        await speak("help");
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (gen === generation.current) {
      lock.current = false;
      setResponding(false);
    }
  }
  useEffect(() => {
    if (!scan || !video.current) return;
    let stop: (() => void) | undefined;
    let dead = false;
    let handled = false;
    import("@zxing/browser").then(async ({ BrowserQRCodeReader }) => {
      try {
        const controls = await new BrowserQRCodeReader().decodeFromVideoDevice(
          undefined,
          video.current!,
          (result) => {
            if (result && !handled && !dead) {
              handled = true;
              if (!plan?.packs.some((p) => p.id === result.getText())) {
                record("scan", false);
                setFeedback("help");
                void speak("help");
              } else if (step === 1) answer(result.getText());
              else {
                const found = plan?.packs.find(
                  (p) => p.id === result.getText(),
                );
                if (found) {
                  const index = plan.packs.indexOf(found);
                  setTarget(index);
                  playPlan([found], index);
                  setFeedback("correct");
                } else {
                  setFeedback("help");
                  void speak("help");
                }
                record("scan", !!found);
              }
              setScan(false);
            }
          },
        );
        if (dead) controls.stop();
        else stop = () => controls.stop();
      } catch {
        if (!dead) {
          setFeedback("help");
          setScan(false);
          speak("help");
        }
      }
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, [scan, step]);
  useEffect(() => {
    if (!plan?.approved) return;
    const timer = setTimeout(
      () => {
        setScan(false);
        save({ ...plan, approved: false });
      },
      Math.max(0, plan.expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [plan]);
  if (!plan) return <main />;
  const valid =
    plan.approved && plan.packs.length > 0 && plan.expires > Date.now();
  const starts = plan.events.filter((e) => e.task === "start");
  const completed = plan.events.filter((e) => e.task === "complete");
  const lastStart = starts.at(-1);
  const lastEnd = completed.filter((e) => e.at >= (lastStart?.at || 0)).at(-1);
  function start() {
    if (lock.current) return;
    lock.current = true;
    setResponding(true);
    setTimeout(() => {
      lock.current = false;
      setResponding(false);
    }, 500);
    if (navigator.serviceWorker)
      void prepareOffline(plan!)
        .then(() => record("offline_ready", true))
        .catch(() => {});
    cancelAudio();
    setScan(false);
    record("start", true);
    setRotation(Math.floor(Math.random() * 3));
    setStep(1);
    setAttempt(0);
    setFeedback("");
    requestAnimationFrame(
      () => void speak((pack?.time || "morning") as keyof typeof prompts),
    );
  }
  const monitor = (
    <section className="card">
      <div className="eyebrow">LIVE TEACH-BACK</div>
      <h2>Rehearsal results</h2>
      <div className="metrics">
        <div>
          <strong>
            {
              plan.events.filter(
                (e) =>
                  ["packet", "quantity", "timing"].includes(e.task) &&
                  e.correct &&
                  e.attempt === 1,
              ).length
            }{" "}
            /{" "}
            {
              plan.events.filter(
                (e) =>
                  ["packet", "quantity", "timing"].includes(e.task) &&
                  e.attempt === 1,
              ).length
            }
          </strong>
          Correct on first try
        </div>
        <div>
          <strong>
            {
              plan.events.filter(
                (e) =>
                  ["packet", "quantity", "timing"].includes(e.task) &&
                  !e.correct,
              ).length
            }
          </strong>
          Incorrect attempts
        </div>
        <div>
          <strong>
            {plan.events.some((e) => e.task === "help") ? "Yes" : "No"}
          </strong>
          Assistance required
        </div>
      </div>
      <p>
        Rehearsal span:{" "}
        {lastStart && lastEnd
          ? Math.round((lastEnd.at - lastStart.at) / 1000)
          : 0}
        s / {plan.events.filter((e) => e.task === "complete").length} completed
      </p>
      <div className="timeline">
        {plan.events
          .slice(-8)
          .reverse()
          .map((e) => (
            <div key={e.id}>
              <span className={e.correct ? "dot" : "dot orange"} />
              <b>{e.task}</b>
              <span>
                {["start", "help", "complete", "offline_ready"].includes(e.task)
                  ? new Date(e.at).toLocaleTimeString()
                  : e.correct
                    ? "Matched"
                    : "Try again"}{" "}
                / attempt {e.attempt}
              </span>
            </div>
          ))}
        {!plan.events.length && <p>Waiting for the participant to begin.</p>}
      </div>
    </section>
  );
  if (patient)
    return (
      <main className="patient">
        <nav>
          <button
            aria-label="Home"
            onClick={() => {
              generation.current++;
              lock.current = false;
              setResponding(false);
              cancelAudio();
              setScan(false);
              setStep(0);
              setFeedback("");
            }}
          >
            <House />
          </button>
          <button
            onPointerDown={() => {
              if (valid && navigator.serviceWorker)
                void prepareOffline(plan)
                  .then(() => record("offline_ready", true))
                  .catch(() => {});
            }}
            className="listen-all"
            aria-label={
              step === 0 ? "Listen to full Tamil plan" : "Replay Tamil guidance"
            }
            onClick={() => {
              if (!valid) return void speak("help");
              if (step === 0) return playPlan(plan.packs);
              void speak(
                step === 1
                  ? pack!.time
                  : step === 2
                    ? "quantity"
                    : step === 3
                      ? "time"
                      : "complete",
              );
            }}
          >
            <Volume2 />
          </button>
          <button
            aria-label="Request pharmacist assistance"
            onClick={() => {
              record("help", false);
              speak("help");
              setFeedback("help");
            }}
          >
            <HelpCircle />
          </button>
        </nav>
        {!valid ? (
          <div className="empty">
            <HelpCircle size={100} />
            <button aria-label="Request help" onClick={() => speak("help")}>
              <Volume2 />
            </button>
          </div>
        ) : (
          <>
            {step === 0 ? (
              <>
                <div className="visual-plan">
                  {plan.packs.map((p, i) => (
                    <button
                      key={p.id}
                      className={
                        "plan-row " +
                        (i === (reading ?? target) ? "chosen " : "") +
                        (i === reading ? "speaking" : "")
                      }
                      aria-pressed={target === i}
                      aria-label={prompts[learningKey(p)]}
                      lang="ta"
                      onClick={() => {
                        setTarget(i);
                        setFeedback("");
                        playPlan([p], i);
                      }}
                    >
                      <span className="schedule-icons">
                        <span className="time-tile">
                          <Time value={p.time} />
                        </span>
                        <span className="shape-tile">
                          <Shape kind={p.shape} />
                        </span>
                        <Tablets n={p.quantity} />
                        <span className="listen-one">
                          <Volume2 size={25} />
                        </span>
                      </span>
                      <span
                        className="days-strip"
                        aria-label={p.days + " days"}
                      >
                        {Array.from({ length: p.days }, (_, day) => (
                          <CalendarDays key={day} size={23} />
                        ))}
                      </span>
                      {(plan.simulated === "device"
                        ? new Date().getHours() < 12
                          ? "morning"
                          : new Date().getHours() < 18
                            ? "afternoon"
                            : "night"
                        : plan.simulated) === p.time && (
                        <Clock3 className="now-clock" size={22} />
                      )}
                    </button>
                  ))}
                </div>
                <button
                  className="primary huge"
                  aria-label="Start practice"
                  onClick={start}
                >
                  <Play size={40} />
                </button>
              </>
            ) : step === 4 ? (
              <div className="complete">
                <Check size={130} />
                <button
                  aria-label="Practise again"
                  onClick={() => {
                    setStep(0);
                    setTarget((target + 1) % plan.packs.length);
                  }}
                >
                  <RotateCcw />
                </button>
              </div>
            ) : (
              <>
                <div className="progress-dots" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <i key={n} className={n <= step ? "filled" : ""} />
                  ))}
                </div>
                <div className="question">
                  {step === 1 ? (
                    <Time value={pack!.time} />
                  ) : (
                    <Shape kind={pack!.shape} />
                  )}
                  <button
                    aria-label="Play question"
                    onClick={() =>
                      speak(
                        step === 2
                          ? "quantity"
                          : step === 3
                            ? "time"
                            : (pack!.time as keyof typeof prompts),
                      )
                    }
                  >
                    <Volume2 />
                  </button>
                </div>
                <fieldset className="answers" disabled={responding}>
                  {step === 1
                    ? plan.packs.map((p) => (
                        <button
                          key={p.id}
                          aria-label={"Select " + p.shape}
                          onClick={() => answer(p.id)}
                        >
                          <Packet pack={p} />
                        </button>
                      ))
                    : step === 2
                      ? [1, 2, 3].map((_, i) => {
                          const n = ((i + rotation) % 3) + 1;
                          return (
                            <button
                              key={n}
                              aria-label={"Select " + n + " tablets"}
                              onClick={() => answer(n)}
                            >
                              <Tablets n={n} />
                            </button>
                          );
                        })
                      : ["morning", "afternoon", "night"].map((_, i) => {
                          const t = ["morning", "afternoon", "night"][
                            (i + rotation) % 3
                          ];
                          return (
                            <button
                              key={t}
                              aria-label={t}
                              onClick={() => answer(t)}
                            >
                              <Time value={t} />
                            </button>
                          );
                        })}
                </fieldset>
                {feedback === "retry" && (
                  <div className="correction">
                    {step === 1 ? (
                      <Shape kind={pack!.shape} />
                    ) : step === 2 ? (
                      <Tablets n={pack!.quantity} />
                    ) : (
                      <Time value={pack!.time} />
                    )}
                    <RotateCcw />
                    {attempt >= 2 && <HelpCircle />}
                  </div>
                )}
              </>
            )}
            {step < 2 &&
              typeof navigator !== "undefined" &&
              !!navigator.mediaDevices?.getUserMedia && (
                <button
                  disabled={responding}
                  aria-label="Scan packet"
                  onClick={() => {
                    setScan(!scan);
                    speak("scan");
                  }}
                >
                  <Camera size={36} />
                </button>
              )}
            {scan && <video ref={video} autoPlay playsInline muted />}
            {feedback === "correct" && <Check size={72} />}
            {feedback === "help" && <HelpCircle size={80} />}
          </>
        )}
      </main>
    );
  return (
    <div className={mode === "simulation" ? "shell simulation" : "shell"}>
      <aside>
        <a className="brand" href="/">
          <img src="/icon.svg" width={36} alt="" />
          Marundhu<span>Match</span>
        </a>
        <div className="eyebrow">CARE WITHOUT BARRIERS</div>
        <nav>
          {[
            ["/pharmacist", "Pharmacist workspace"],
            ["/simulation", "Virtual pharmacy"],
            ["/patient", "Patient experience"],
          ].map(([href, label]) => (
            <a
              key={href}
              className={mode === href.slice(1) ? "selected" : ""}
              href={href}
            >
              <LayoutDashboard size={19} />
              {label}
            </a>
          ))}
        </nav>
        <div className="aside-bottom">
          <ShieldCheck />
          <p>
            Fictional medicines only.
            <br />
            Educational simulation.
          </p>
          <small>
            TEAM TEMP - UNSCRIPTED 26
            <br />
            VIT CHENNAI
          </small>
        </div>
      </aside>
      <main className="staff">
        <header>
          <a href="/" className="crumb">
            <img src="/icon.svg" width={28} alt="" />
            Marundhu Match
          </a>
          <span className="badge">
            <span className="dot" />
            {connection}
          </span>
        </header>
        {mode === "home" ? (
          <>
            <section className="hero">
              <div>
                <div className="eyebrow">UNDERSTAND. RECOGNISE. REHEARSE.</div>
                <h1>
                  Care that speaks
                  <br />
                  your language.
                </h1>
                <p>Understand your medicines without reading.</p>
                <p className="muted">
                  Match a packet, count the tablets and recognise the time of
                  day with Tamil voice guidance.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    location.href = "/pharmacist";
                  }}
                >
                  Start Live Demo <ArrowRight size={20} />
                </button>
                <small>
                  Fictional medicines only. No physical packets needed.
                </small>
              </div>
              <div className="hero-art">
                <div className="floating">
                  <Volume2 /> Tamil voice guidance
                </div>
                <Packet pack={plan.packs[0] || sample().packs[0]} />
                {plan.packs[1] && <Packet pack={plan.packs[1]} />}
                <div className="floating">
                  <ShieldCheck /> Learn through practice
                </div>
              </div>
            </section>
            <div className="entries">
              {[
                [
                  "pharmacist",
                  "Pharmacist dashboard",
                  "Review fictional instructions and activate a visual plan.",
                ],
                [
                  "patient",
                  "Patient experience",
                  "Explore shapes, tablets, time and Tamil audio.",
                ],
                [
                  "simulation",
                  "Virtual pharmacy",
                  "Display scannable virtual packets on your laptop.",
                ],
              ].map(([r, t, d]) => (
                <a className="card" key={r} href={"/" + r}>
                  <ScanLine />
                  <h3>{t}</h3>
                  <p>{d}</p>
                  <ArrowRight />
                </a>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="heading">
              <div className="eyebrow">
                {mode === "simulation"
                  ? "THE VIRTUAL PHARMACY"
                  : "PHARMACIST WORKSPACE"}
              </div>
              <h1>
                {mode === "simulation"
                  ? "Virtual medicine packets"
                  : "Review a prescription"}
              </h1>
              <p>
                Educational simulation - No real prescriptions or patient
                information.
              </p>
            </div>
            <div className="toolbar">
              <button
                disabled={extracting || busy}
                onClick={() => {
                  save(sample());
                  setPreview("");
                  setNotice("");
                  setSourceMode("Built-in sample mode");
                }}
              >
                Load sample A
              </button>
              <button
                disabled={extracting || busy}
                onClick={() => {
                  save(sample(true));
                  setPreview("");
                  setNotice("");
                  setSourceMode("Built-in sample mode");
                }}
              >
                Load sample B
              </button>
              <button
                onClick={() => {
                  setPreview("");
                  setNotice("");
                  setSourceMode("Incomplete sample");
                  save({
                    ...sample(),
                    packs: sample().packs.map((p, i) => ({
                      ...p,
                      quantity: i ? 2 : 0,
                    })),
                  });
                }}
              >
                Incomplete sample
              </button>
              <button
                onClick={() => {
                  void reset().catch(() =>
                    setNotice("Could not reset. Check the connection."),
                  );
                }}
              >
                <RotateCcw size={16} />
                Reset rehearsal
              </button>
              <button
                disabled={extracting || busy}
                onClick={() => {
                  save(sample());
                  setPreview("");
                  setNotice("");
                  setSourceMode("Built-in sample mode");
                }}
              >
                New session
              </button>
              <a className="button" href="/patient" target="_blank">
                Open patient view
              </a>
              <button
                aria-label="Toggle fullscreen"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen?.()
                }
              >
                <Maximize size={16} />
              </button>
            </div>{" "}
            {valid && (
              <div className="actions">
                {mode !== "simulation" && (
                  <a
                    className="button primary"
                    href="/simulation"
                    target="_blank"
                  >
                    Show virtual packets <ArrowRight size={17} />
                  </a>
                )}
                {process.env.NODE_ENV === "development" && !plan.sessionId && (
                  <button disabled={busy} onClick={openRoom}>
                    {plan.room ? "New Wi-Fi session" : "Pair phone on Wi-Fi"}
                  </button>
                )}
                <span>Rehearsal only</span>
              </div>
            )}
            {valid && pairLink && (
              <section className="card pairing">
                <img src={pairQR} width={230} alt="Pair phone" />
                <div>
                  <h2>Scan to pair your phone</h2>
                  <p>
                    One use within ten minutes.{" "}
                    {plan.room
                      ? "Use the same Wi-Fi. Keep the laptop server running. On HTTP, use illustrated answers. Camera and offline replay require HTTPS."
                      : ""}
                  </p>
                  <input
                    aria-label="Pairing link"
                    readOnly
                    value={pairLink}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(pairLink);
                        setNotice("Link copied");
                      } catch {
                        setNotice("Select and copy the link manually.");
                      }
                    }}
                  >
                    Copy link
                  </button>
                </div>
              </section>
            )}
            {notice && <p className="notice">{notice}</p>}
            {mode === "pharmacist" ? (
              <>
                <section className="card">
                  <div className="eyebrow">01 / FICTIONAL PRESCRIPTION</div>
                  <h2>Check each medicine</h2>
                  <p>{sourceMode}</p>
                  <label>
                    <input
                      type="checkbox"
                      checked={demoConsent}
                      onChange={(e) => setDemoConsent(e.target.checked)}
                    />
                    This is a fictional Demo Alpha/Beta prescription with no
                    real patient information
                  </label>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files[0];
                      if (file) void upload(file);
                    }}
                  >
                    <input
                      aria-label="Upload fictional prescription"
                      type="file"
                      accept="image/png,image/jpeg"
                      disabled={!demoConsent || extracting}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void upload(file);
                        e.target.value = "";
                      }}
                    />
                    {extracting
                      ? "Extracting fictional instructions..."
                      : "Choose or drop a fictional prescription image"}
                  </div>
                  <div className="review">
                    <div className="paper">
                      {preview && (
                        <img
                          src={preview}
                          alt="Original fictional prescription"
                          style={{ maxWidth: "100%" }}
                        />
                      )}
                      {!preview && (
                        <>
                          <b>TEMP / DEMONSTRATION PHARMACY</b>
                          <hr />
                          <h3>Fictional prescription</h3>
                          {plan.packs.map((p) => (
                            <p key={p.id}>
                              {p.name} - {p.quantity || "Missing"} tablet(s),{" "}
                              {p.time}, {p.days} demonstration days.
                            </p>
                          ))}
                          <hr />
                          <small>FOR EDUCATIONAL SIMULATION ONLY</small>
                        </>
                      )}
                    </div>
                    <div>
                      {plan.packs.map((p, i) => (
                        <div className="edit" key={p.id}>
                          <Shape kind={p.shape} />
                          <b>{p.name}</b>
                          {sourceMode.startsWith("Manual entry") &&
                            plan.packs.length > 1 &&
                            !plan.approved && (
                              <button
                                onClick={() =>
                                  save({
                                    ...plan,
                                    packs: plan.packs.filter(
                                      (q) => q.id !== p.id,
                                    ),
                                  })
                                }
                              >
                                Remove row
                              </button>
                            )}
                          <label>
                            Tablets
                            <select
                              disabled={plan.approved}
                              value={p.quantity}
                              onChange={(e) =>
                                save({
                                  ...plan,
                                  packs: plan.packs.map((q, j) =>
                                    i === j
                                      ? {
                                          ...q,
                                          quantity: +e.target.value,
                                          reviewed: false,
                                        }
                                      : q,
                                  ),
                                })
                              }
                            >
                              <option value={0}>Missing</option>
                              {[1, 2, 3].map((n) => (
                                <option key={n}>{n}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Time
                            <select
                              disabled={plan.approved}
                              value={p.time}
                              onChange={(e) =>
                                save({
                                  ...plan,
                                  packs: plan.packs.map((q, j) =>
                                    i === j
                                      ? {
                                          ...q,
                                          time: e.target.value,
                                          reviewed: false,
                                        }
                                      : q,
                                  ),
                                })
                              }
                            >
                              {["", "morning", "afternoon", "night"].map(
                                (t) => (
                                  <option key={t} value={t}>
                                    {t || "Missing"}
                                  </option>
                                ),
                              )}
                            </select>
                          </label>
                          <label>
                            Days
                            <input
                              type="number"
                              min={1}
                              max={7}
                              disabled={plan.approved}
                              placeholder="Days"
                              value={p.days || ""}
                              onChange={(e) =>
                                save({
                                  ...plan,
                                  packs: plan.packs.map((q, j) =>
                                    i === j
                                      ? {
                                          ...q,
                                          days: +e.target.value,
                                          reviewed: false,
                                        }
                                      : q,
                                  ),
                                })
                              }
                            />
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              disabled={plan.approved}
                              checked={!!p.reviewed}
                              onChange={(e) =>
                                save({
                                  ...plan,
                                  packs: plan.packs.map((q, j) =>
                                    i === j
                                      ? { ...q, reviewed: e.target.checked }
                                      : q,
                                  ),
                                })
                              }
                            />
                            Verified against the original
                          </label>
                          <small>
                            {p.source} {p.missing?.join(", ")}{" "}
                            {p.reviewRequired ? "Source requires review" : ""}
                          </small>
                        </div>
                      ))}
                      {configured && !plan.approved && (
                        <button
                          className="primary"
                          disabled={
                            extracting ||
                            busy ||
                            !approvedSchema.safeParse(plan).success
                          }
                          onClick={() => {
                            save({ ...plan, approved: true });
                            setNotice("");
                            setConnection("Local demo / same browser");
                            revealActions();
                          }}
                        >
                          Approve for laptop demo
                        </button>
                      )}
                      <button
                        className={
                          configured && !plan.approved ? "" : "primary"
                        }
                        disabled={
                          extracting ||
                          busy ||
                          plan.approved ||
                          !approvedSchema.safeParse(plan).success
                        }
                        onClick={activate}
                      >
                        <ShieldCheck size={18} />
                        {plan.approved
                          ? "Approved and active"
                          : configured
                            ? "Approve with Supabase"
                            : "Approve for laptop demo"}
                      </button>

                      <p>
                        Check quantity, time and duration, then confirm each
                        row.
                      </p>
                    </div>
                  </div>
                </section>
                <section className="card">
                  <h2>Demonstration controls</h2>
                  <label>
                    Simulated time{" "}
                    <select
                      value={plan.simulated}
                      onChange={(e) => void clock(e.target.value)}
                    >
                      {["device", "morning", "afternoon", "night"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <p>
                    {connection}. Pairing links expire after ten minutes and
                    work once.
                  </p>
                  <p>
                    Tamil voice uses an installed ta-IN voice when available;
                    otherwise visual guidance remains available.
                  </p>
                  <button onClick={() => speak("welcome")}>
                    <Volume2 />
                    Preview browser voice
                  </button>
                  <AudioSetup key={plan.id} plan={plan} />
                  <button
                    disabled={!plan.approved}
                    onClick={() =>
                      prepareOffline(plan)
                        .then(() =>
                          setNotice(
                            "Offline ready on this browser: app, scanner, plan and approved audio cached. Remote revocation cannot be detected offline.",
                          ),
                        )
                        .catch((e) =>
                          setNotice("Not offline ready: " + e.message),
                        )
                    }
                  >
                    Prepare this device for offline replay
                  </button>
                  <p>
                    {plan.events.some((e) => e.task === "offline_ready")
                      ? "Patient reported successful resource caching"
                      : "Patient offline readiness not confirmed"}
                  </p>
                </section>
                {monitor}
              </>
            ) : (
              <>
                <div className="toolbar">
                  <button onClick={() => setSplit(!split)}>
                    <Activity />
                    Toggle live monitoring
                  </button>
                  {!valid && (
                    <a className="button primary" href="/pharmacist">
                      Review and approve a plan first
                    </a>
                  )}
                </div>
                {valid && (
                  <div className={split ? "split" : ""}>
                    <div className="pack-grid">
                      {plan.packs.map((p) => (
                        <section className="pack-card" key={p.id}>
                          <div className="eyebrow">VIRTUAL MEDICINE PACKET</div>
                          <h2>{p.name}</h2>
                          <Packet pack={p} qr />
                          <div className="pack-details">
                            <Time value={p.time} />
                            <Tablets n={p.quantity} />
                          </div>
                        </section>
                      ))}
                    </div>
                    {split && monitor}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
