"use client";
import Recording from "@/components/recording";
import { useEffect, useState } from "react";
import { request, type Plan, type Item, symbols, slots } from "@/lib/workspace";
import { HandHelping, Camera, Check } from "lucide-react";

const options: Record<string, string[]> = {
  symbol: Object.keys(symbols),
  quantity: ["1", "2", "3"],
  slot: Object.keys(slots),
  food: ["before food", "with food", "after food"],
};
export default function Guide() {
  const [id, select] = useState("");
  const [plan, display] = useState<Plan>();
  const [message, say] = useState("");
  const [step, next] = useState(-1);
  const [busy, wait] = useState(false);
  useEffect(() => {
    select(sessionStorage.getItem("training-plan") || "");
  }, []);
  useEffect(() => {
    if (!id) return;
    let live = true;
    function hide() {
      display(undefined);
      next(-1);
    }
    async function check() {
      if (document.hidden || !navigator.onLine) {
        hide();
        return;
      }
      try {
        const data = await request<Plan>("access", "read", { id });
        if (
          live &&
          !document.hidden &&
          navigator.onLine &&
          data.expires &&
          Date.parse(data.expires) > Date.now()
        )
          display(data);
      } catch {
        if (live) {
          hide();
          say("Cannot confirm this plan. Check your connection or ask staff.");
        }
      }
    }
    void check();
    const timer = setInterval(check, 5000);
    window.addEventListener("offline", hide);
    document.addEventListener("visibilitychange", check);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("offline", hide);
      document.removeEventListener("visibilitychange", check);
    };
  }, [id]);
  useEffect(() => {
    if (!plan?.expires) return;
    const timer = setTimeout(
      () => display(undefined),
      Math.max(0, Date.parse(plan.expires) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [plan]);
  async function act(op: string, data: object = {}) {
    wait(true);
    say("");
    try {
      if (op === "redeem") {
        const version = await request<string>("access", op, {
          ticket: location.hash.slice(1),
        });
        history.replaceState(null, "", "/guide");
        sessionStorage.setItem("training-plan", version);
        select(version);
        await request("access", "view", {
          id: version,
          event: crypto.randomUUID(),
        });
        return;
      }
      const result = await request<boolean>("access", op, {
        id,
        event: crypto.randomUUID(),
        ...data,
      });
      if (op === "answer") {
        if (result) {
          next(step + 1);
          say("✓ Correct");
        } else say("Please try again or ask for help.");
      } else
        say(
          op === "help"
            ? "Help request recorded. Tell staff in person too."
            : op === "scan"
              ? "Packet matched"
              : "Self-report saved",
        );
    } catch {
      say("Unable to confirm. Ask the pharmacist.");
      display(undefined);
    } finally {
      wait(false);
    }
  }
  async function scan(file: File, item: Item) {
    const url = URL.createObjectURL(file);
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      const code = await new BrowserQRCodeReader().decodeFromImageUrl(url);
      if (code.getText() !== item.packet) {
        say("Different packet. Ask staff.");
        return;
      }
      await act("scan", { item: item.id, packet: code.getText() });
    } catch {
      say("Could not read packet. Ask staff.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const category = Object.keys(options)[step % 4];
  const current = plan?.items[Math.floor(step / 4)];
  return (
    <main className="mx-auto max-w-lg p-5 text-center text-[#123B4A]">
      <h1>My packets</h1>
      <p>Training only · Do not take medicine</p>
      <div role="status" className="sticky top-0 bg-amber-50 p-2">
        {message}
      </div>
      <a className="button" href="/family">
        Caregiver view
      </a>
      <fieldset disabled={busy}>
        <a
          className="button"
          href="/workspace"
          target="_blank"
          rel="noreferrer"
        >
          Sign in
        </a>
        <button onClick={() => act("redeem")}>Pair with scanned code</button>
        {plan && (
          <>
            <button className="primary w-full my-4" onClick={() => act("help")}>
              <HandHelping /> Ask for help
            </button>
            <details>
              <summary className="p-4 cursor-pointer">
                Share with caregiver
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const email = new FormData(e.currentTarget).get("email");
                  if (
                    confirm(
                      "Give " + email + " read access for up to 24 hours?",
                    )
                  )
                    void request("family", "grant", { id, email })
                      .then(() => say("Shared"))
                      .catch(() => say("Check confirmed email and pairing"));
                }}
              >
                <input
                  type="email"
                  name="email"
                  aria-label="Caregiver email"
                  required
                  placeholder="Caregiver email"
                  className="p-3 border"
                />
                <button>Share this schedule</button>
                <button
                  type="button"
                  onClick={() =>
                    request("family", "withdraw", { id })
                      .then(() => say("Sharing stopped"))
                      .catch(() => say("Unable to stop sharing"))
                  }
                >
                  Stop all sharing
                </button>
              </form>
            </details>
            {step < 0 ? (
              <>
                {plan.items.map((i) => (
                  <section
                    className="p-5 my-4 rounded-3xl bg-white shadow-sm"
                    key={i.id}
                  >
                    <div className="text-8xl">{symbols[i.symbol]}</div>
                    <h2>
                      {i.symbol} · {i.label}
                    </h2>
                    <Recording id={id} item={i.id} />
                    <div className="text-5xl my-5">
                      {slots[i.slot]} {"💊".repeat(i.quantity)}
                    </div>
                    <p>
                      {i.quantity} whole tablet(s) every {i.slot}, {i.food},{" "}
                      {i.days} day(s) from approval.
                    </p>
                    <label className="button relative overflow-hidden">
                      <Camera /> Scan packet
                      <input
                        aria-label="Scan packet"
                        className="absolute inset-0 opacity-0"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void scan(f, i);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      onClick={() => {
                        if (
                          confirm("Save as self-reported taken for training?")
                        )
                          void act("self_report", { item: i.id });
                      }}
                    >
                      <Check /> Report taken
                    </button>
                  </section>
                ))}
                <button className="primary" onClick={() => next(0)}>
                  Practise together
                </button>
              </>
            ) : (
              <>
                {current ? (
                  <section>
                    <h2>{current.label}</h2>
                    <p>Choose the matching {category}</p>
                    {options[category].map((response) => (
                      <button
                        key={response}
                        onClick={() =>
                          act("answer", {
                            item: current.id,
                            category,
                            response,
                          })
                        }
                      >
                        <span className="text-3xl">
                          {symbols[response] ||
                            slots[response] ||
                            (category === "quantity"
                              ? "💊".repeat(Number(response))
                              : "")}
                        </span>
                        {response}
                      </button>
                    ))}
                  </section>
                ) : (
                  <h2>Practice complete</h2>
                )}
                <button onClick={() => next(-1)}>Back to packets</button>
              </>
            )}
          </>
        )}
      </fieldset>
    </main>
  );
}
