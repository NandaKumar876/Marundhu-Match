"use client";
import Recording from "./recording";
import { useState, useEffect } from "react";
import QRCode from "qrcode";
import { request, symbols, type Plan } from "@/lib/workspace";

type Report = {
  paired: boolean;
  completed: string;
  attempts: number;
  retries: number;
  events: Record<string, number> | null;
};
export default function Counter({
  plan,
  branch,
}: {
  plan: Plan;
  branch: string;
}) {
  const [qr, setQR] = useState("");
  const [labels, setLabels] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [report, setReport] = useState<Report>();
  const [open, toggle] = useState(false);
  const [width, resize] = useState(80);
  const id = plan.id;
  useEffect(() => {
    if (!open) return;
    let live = true;
    async function poll() {
      try {
        const data = await request<Report>("access", "report", { branch, id });
        if (live) {
          setReport(data);
          if (data.paired) setQR("");
        }
      } catch {
        if (live) {
          setReport(undefined);
          setQR("");
          setStatus("Access unavailable. Refresh the workspace.");
        }
      }
    }
    window.addEventListener("training-refresh", poll);
    void poll();
    const timer = setInterval(poll, 5000);
    return () => {
      live = false;
      window.removeEventListener("training-refresh", poll);
      clearInterval(timer);
    };
  }, [open, id, branch]);
  useEffect(() => {
    if (!qr) return;
    const timer = setTimeout(() => setQR(""), 590000);
    return () => clearTimeout(timer);
  }, [qr]);
  async function act(op: string) {
    setStatus("");
    setQR("");
    try {
      const ticket = await request<string>("access", op, { branch, id });
      if (op === "issue")
        setQR(
          await QRCode.toDataURL(location.origin + "/guide#" + ticket, {
            width: 280,
          }),
        );
      else setStatus("Saved");
    } catch {
      setStatus("Action unavailable. Refresh and check access.");
    }
  }
  async function print() {
    try {
      await request("access", "report", { branch, id });
      setLabels(
        await Promise.all(
          plan.items.map((i) => QRCode.toDataURL(i.packet, { width: 200 })),
        ),
      );
    } catch {
      setStatus("Unable to prepare labels");
    }
  }
  return (
    <details className="w-full" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Labels, pairing and understanding</summary>
      {plan.items.map((i) => (
        <details key={i.id}>
          <summary>Review training MP3 · {i.label}</summary>
          <Recording id={id} item={i.id} branch={branch} />
        </details>
      ))}
      <button onClick={() => void print()}>Prepare labels</button>
      <button
        onClick={() => {
          if (
            confirm(
              "Disconnect any previous account and issue a 10-minute code?",
            )
          )
            void act("issue");
        }}
      >
        New pairing QR
      </button>
      <button onClick={() => void act("disconnect")}>Disconnect</button>
      {qr && (
        <>
          <img src={qr} alt="Single use pairing code" />
          <p>
            Scan privately within 10 minutes. Sign in to the training account
            first.
          </p>
        </>
      )}
      <p role="status">{status}</p>
      {report && (
        <>
          <p>
            {report.paired ? "Connected" : "Awaiting pairing"} ·{" "}
            {report.attempts} answers · {report.retries} incorrect ·{" "}
            {report.completed ? "Check complete" : "Check pending"}
          </p>
          <p>
            Help requests {report.events?.help || 0} · Audio starts{" "}
            {report.events?.play || 0} · Scans {report.events?.scan || 0} ·
            Self-reports {report.events?.self_report || 0} · Views{" "}
            {report.events?.view || 0}
          </p>
          {report.paired && (
            <button onClick={() => void act("explain")}>
              Record pharmacist explanation
            </button>
          )}
        </>
      )}
      {!!labels.length && (
        <>
          <label>
            Label width in mm{" "}
            <select
              value={width}
              onChange={(e) => resize(Number(e.target.value))}
            >
              {[58, 80, 100].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              document.body.dataset.print = id;
              window.print();
              delete document.body.dataset.print;
            }}
          >
            Print or save PDF
          </button>
          <button onClick={() => setLabels([])}>Close preview</button>
          <style>{`@media print{body *{visibility:hidden}body[data-print="${id}"] .printLabels[data-plan="${id}"],body[data-print="${id}"] .printLabels[data-plan="${id}"] *{visibility:visible}.printLabels{position:absolute;inset:0}.printLabels figure{break-inside:avoid}}`}</style>
          <div className="printLabels flex flex-wrap" data-plan={id}>
            {plan.items.map((item, i) => (
              <figure
                className="border p-2 text-center"
                style={{ width: width + "mm" }}
                key={item.id}
              >
                TRAINING ONLY
                <div className="text-6xl">{symbols[item.symbol]}</div>
                {item.symbol} · {item.packet.slice(0, 8)}
                <img
                  width="110"
                  className="mx-auto"
                  src={labels[i]}
                  alt="Packet identifier"
                />
              </figure>
            ))}
          </div>
        </>
      )}
    </details>
  );
}
