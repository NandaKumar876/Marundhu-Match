"use client";
import Operations from "@/components/operations";
import Counter from "@/components/counter";
import { useState, useEffect, type FormEvent } from "react";
import { Building2, ClipboardCheck, Pill, LogOut } from "lucide-react";
import {
  request,
  preview,
  symbols,
  slots,
  type Branch,
  type Batch,
  type Medicine,
  type Plan,
} from "@/lib/workspace";

function choose(name: string, choices: string[]) {
  return (
    <select name={name} aria-label={name} required defaultValue="">
      <option value="" disabled>
        {name}
      </option>
      {choices.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
export default function Workspace() {
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [branch, select] = useState("");
  const [status, show] = useState("");
  const [busy, lock] = useState(false);
  const [catalogue, stock] = useState<Medicine[]>([]);
  const [history, batches] = useState<Batch[]>([]);
  const [plans, queue] = useState<Plan[]>([]);
  const [rows, load] = useState<ReturnType<typeof preview>>([]);
  const [count, size] = useState(1);
  const [query, search] = useState("");
  const position = branches?.find((b) => b.id === branch)?.position;
  const pharmacist = position === "pharmacist";
  const admin = position === "organisation_admin";
  async function run(task: () => Promise<void>) {
    lock(true);
    show("");
    try {
      await task();
    } catch (e) {
      show(e instanceof Error ? e.message : "Connection failed");
    } finally {
      lock(false);
    }
  }
  async function refresh(id: string) {
    select(id);
    queue([]);
    stock([]);
    batches([]);
    load([]);
    search("");
    if (!id) return;
    const [meds, imports, list] = await Promise.all([
      request<Medicine[]>("catalogue", "search", { branch: id }),
      request<Batch[]>("catalogue", "history", { branch: id }),
      request<Plan[]>("care", "list", { branch: id }),
    ]);
    stock(meds);
    batches(imports);
    queue(list);
  }
  useEffect(() => {
    void run(async () => {
      try {
        setBranches(await request<Branch[]>("identity", "list"));
      } catch (e) {
        if (!(e instanceof Error && e.message === "Sign in required")) throw e;
      }
    });
  }, []);
  function change(area: string, op: string, data: object) {
    void run(async () => {
      const result = await request<Branch[]>(area, op, {
        ...data,
        branch: branch || undefined,
      });
      if (area === "identity") setBranches(result);
      await refresh(branch);
      show("Saved");
    });
  }
  const [connection, setConnection] = useState("Connecting");
  useEffect(() => {
    if (!branch) return;
    const controller = new AbortController();
    const signal = controller.signal;
    let retry: ReturnType<typeof setTimeout>;
    let loading = false;
    async function reconcile() {
      if (loading || signal.aborted) return;
      loading = true;
      try {
        const current = await request<Plan[]>("care", "list", { branch });
        if (!signal.aborted) {
          queue(current);
          window.dispatchEvent(new Event("training-refresh"));
        }
      } catch {
        if (!signal.aborted) {
          select("");
          queue([]);
          stock([]);
          batches([]);
          load([]);
          show(
            "Unable to verify branch access. Check your connection and select the branch again.",
          );
        }
      } finally {
        loading = false;
      }
    }
    async function watch() {
      try {
        const response = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            area: "care",
            op: "watch",
            payload: { branch },
          }),
          signal,
        });
        if (!response.ok || !response.body) throw Error();
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        while (!signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && !signal.aborted) {
            setConnection("Live updates connected");
            void reconcile();
          }
        }
      } catch {
        /* periodic reconciliation continues */
      }
      if (!signal.aborted) {
        setConnection("Periodic refresh · reconnecting");
        retry = setTimeout(watch, 6000);
      }
    }
    setConnection("Connecting");
    void watch();
    const timer = setInterval(reconcile, 30000);
    return () => {
      controller.abort();
      clearTimeout(retry);
      clearInterval(timer);
    };
  }, [branch]);
  const pending = plans.filter((p) => !p.approved_at);
  return (
    <main className="desk mx-auto max-w-5xl px-5 py-8">
      <style>{`
 .desk{color:#123B4A}.desk section{margin:20px 0;background:white;border:1px solid #d7e7e2;border-radius:20px;padding:clamp(16px,4vw,32px)}
 .desk h2{display:flex;align-items:center;gap:12px;margin-bottom:16px}
 .desk input:not([type=checkbox]),.desk select{min-height:48px;max-width:100%;border:1px solid #8baaa6;padding:10px;border-radius:10px;background:white}
 .desk input[type=checkbox]{width:22px;height:22px;vertical-align:middle}
 .desk form,.desk article{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0}
 .desk article{border-top:1px solid #dae7e5;padding-top:14px}
 .desk label{display:block}.desk p{color:#435e61}.desk a{text-decoration:underline}
 .desk summary{padding:14px 0;cursor:pointer;font-weight:bold}
 `}</style>
      <div className="flex items-center justify-between">
        <a href="/">Marundhu Match</a>
        {branches && (
          <button
            onClick={() =>
              run(async () => {
                await request("auth", "logout");
                location.reload();
              })
            }
          >
            <LogOut /> Sign out
          </button>
        )}
      </div>
      <h1 className="mt-7">Training workspace</h1>
      <p>Fictional records only · Never enter patient information</p>
      <div
        className="sticky top-0 z-10 bg-amber-50 text-amber-950"
        role="status"
      >
        {busy ? "Working…" : status}
      </div>
      <fieldset disabled={busy} className="min-w-0">
        {!branches ? (
          <section>
            <h2>Staff sign-in</h2>
            <form
              onSubmit={(e) => {
                const data = values(e);
                const op =
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) || "login";
                void run(async () => {
                  const list = await request<Branch[] | null>("auth", op, data);
                  if (list) setBranches(list);
                  else show("Check your email to continue.");
                });
              }}
            >
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-label="Email"
                placeholder="Work email"
              />
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                aria-label="Password"
                placeholder="Password · 12+ characters"
              />
              <button className="primary" value="login">
                Sign in
              </button>
              <button value="signup">Register</button>
              <details className="w-full">
                <summary>Recover account</summary>
                <button value="recover">Email a recovery code</button>
                <input
                  name="code"
                  aria-label="Recovery code"
                  placeholder="Recovery code"
                />
                <button value="reset">Set password entered above</button>
              </details>
            </form>
          </section>
        ) : (
          <>
            <section>
              <h2>
                <Building2 />
                Organisation
              </h2>
              <select
                aria-label="Branch"
                value={branch}
                onChange={(e) => run(() => refresh(e.target.value))}
              >
                <option value="">Select a branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.branch} · {b.position}
                  </option>
                ))}
              </select>
              <form onSubmit={(e) => change("identity", "create", values(e))}>
                <input
                  name="name"
                  required
                  placeholder="Training organisation"
                  aria-label="Organisation name"
                />
                <button>Create organisation</button>
              </form>
              {admin && (
                <details>
                  <summary>Manage confirmed staff</summary>
                  <form
                    onSubmit={(e) => {
                      const data = values(e);
                      change("identity", String(data.operation), data);
                    }}
                  >
                    <input
                      type="email"
                      required
                      name="email"
                      placeholder="Staff email"
                      aria-label="Staff email"
                    />
                    {choose("operation", ["add", "suspend", "restore"])}
                    {choose("position", [
                      "assistant",
                      "pharmacist",
                      "doctor",
                      "hospital_admin",
                    ])}
                    <button>Apply</button>
                  </form>
                </details>
              )}
            </section>
            {branch && (
              <div key={branch}>
                <section>
                  <h2>
                    <ClipboardCheck />
                    Overview
                  </h2>
                  <p role="status">{connection}</p>
                  <p>
                    {pending.length} pending review ·{" "}
                    {
                      plans.filter(
                        (p) =>
                          !p.revoked &&
                          p.expires &&
                          Date.parse(p.expires) > Date.now(),
                      ).length
                    }{" "}
                    active plans
                  </p>
                  <button onClick={() => run(() => refresh(branch))}>
                    Refresh
                  </button>
                </section>
                {position && position !== "assistant" && (
                  <Operations
                    branch={branch}
                    position={position}
                    plans={plans}
                  />
                )}
                <section>
                  <h2>
                    <Pill />
                    Medicine catalogue
                  </h2>
                  <input
                    type="search"
                    placeholder="Name, code or barcode"
                    aria-label="Search catalogue"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <p>Showing results from the first 500 products.</p>
                  {catalogue
                    .filter((m) =>
                      [m.generic, m.brand, m.code, m.barcode]
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((m) => (
                      <article key={m.id}>
                        {m.code} · {m.generic} {m.brand} {m.strength} {m.form}{" "}
                        {m.route}
                        {m.verified_at ? (
                          " · Verified"
                        ) : pharmacist ? (
                          <button
                            onClick={() =>
                              change("catalogue", "verify", { id: m.id })
                            }
                          >
                            Verify product
                          </button>
                        ) : (
                          " · Pending"
                        )}
                      </article>
                    ))}
                  {(admin || pharmacist || position === "assistant") && (
                    <details>
                      <summary>Import CSV or enter one product</summary>
                      <a href="/training.csv" download>
                        Download fictional example
                      </a>
                      <input
                        type="file"
                        accept=".csv"
                        aria-label="CSV file"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          load([]);
                          if (f)
                            void run(async () => {
                              if (f.size > 200000)
                                throw Error("Maximum 200 KB");
                              load(preview(await f.text()));
                            });
                        }}
                      />
                      <form
                        onSubmit={(e) => {
                          const data = values(e);
                          load([data as ReturnType<typeof preview>[number]]);
                        }}
                      >
                        {["code", "generic", "strength", "form", "route"].map(
                          (x) => (
                            <input
                              required
                              key={x}
                              name={x}
                              placeholder={x}
                              aria-label={x}
                            />
                          ),
                        )}
                        <button>Preview product</button>
                      </form>
                      {rows.length > 0 && (
                        <>
                          <pre className="max-h-56 overflow-auto">
                            {rows
                              .map((r) => Object.values(r).join(" · "))
                              .join("\n")}
                          </pre>
                          <form
                            onSubmit={(e) =>
                              change("catalogue", "import", {
                                ...values(e),
                                rows,
                              })
                            }
                          >
                            <input
                              required
                              name="source"
                              placeholder="Source reference"
                              aria-label="Source"
                            />
                            <input
                              required
                              name="version"
                              placeholder="Version"
                              aria-label="Version"
                            />
                            <button>Import {rows.length} rows</button>
                          </form>
                        </>
                      )}
                      {history.map((h) => (
                        <article key={h.id}>
                          {h.reference} · {h.version}{" "}
                          {h.withdrawn
                            ? "Withdrawn"
                            : (admin || pharmacist) && (
                                <button
                                  onClick={() => {
                                    if (
                                      confirm(
                                        "Withdraw this batch from future selection?",
                                      )
                                    )
                                      change("catalogue", "rollback", {
                                        id: h.id,
                                      });
                                  }}
                                >
                                  Withdraw batch
                                </button>
                              )}
                        </article>
                      ))}
                    </details>
                  )}
                </section>
                {["doctor", "assistant", "pharmacist"].includes(
                  position || "",
                ) && (
                  <section>
                    <h2>New prescription</h2>
                    <p>
                      Once daily, whole oral tablets, equal durations, starting
                      on approval day in India. Refer all other schedules to a
                      pharmacist.
                    </p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        const alias = data.get("alias");
                        const existing = plans.find((p) => p.alias === alias);
                        if (
                          existing &&
                          !confirm(
                            "Replace revision " +
                              existing.revision +
                              " and immediately revoke the old plan?",
                          )
                        )
                          return;
                        const items = Array.from({ length: count }, (_, i) =>
                          Object.fromEntries(
                            [
                              "medicine",
                              "quantity",
                              "slot",
                              "days",
                              "food",
                              "symbol",
                            ].map((k) => [k, data.getAll(k)[i]]),
                          ),
                        );
                        change("care", "draft", {
                          alias,
                          id: existing?.id,
                          items,
                        });
                      }}
                    >
                      <input
                        name="alias"
                        pattern="TEST-[A-Z0-9]{4,12}"
                        required
                        placeholder="TEST-0001"
                        aria-label="Fictional patient code"
                      />
                      <label>
                        Packets{" "}
                        <select
                          value={count}
                          onChange={(e) => size(Number(e.target.value))}
                        >
                          {[1, 2, 3, 4].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      {Array.from({ length: count }, (_, i) => (
                        <fieldset className="flex flex-wrap gap-2" key={i}>
                          <legend>Packet {i + 1}</legend>
                          <select
                            required
                            name="medicine"
                            aria-label="Verified product"
                            defaultValue=""
                          >
                            <option value="" disabled>
                              Verified tablet
                            </option>
                            {catalogue
                              .filter((m) => m.verified_at)
                              .map((m) => (
                                <option value={m.id} key={m.id}>
                                  {m.generic} {m.brand} {m.strength} {m.code}
                                </option>
                              ))}
                          </select>
                          {choose("quantity", ["1", "2", "3"])}
                          {choose("slot", Object.keys(slots))}
                          {choose("days", ["1", "2", "3", "4", "5", "6", "7"])}
                          {choose("food", [
                            "before food",
                            "with food",
                            "after food",
                          ])}
                          {choose("symbol", Object.keys(symbols))}
                        </fieldset>
                      ))}
                      <button className="primary">Save for review</button>
                    </form>
                  </section>
                )}
                <section>
                  <h2>Verification queue and plans</h2>
                  {!plans.length && <p>No prescriptions in this branch.</p>}
                  {plans.map((p) => (
                    <article key={p.id}>
                      <strong>
                        {p.alias} · v{p.revision}
                      </strong>
                      {p.revoked
                        ? "Revoked"
                        : p.expires
                          ? "Valid until " +
                            new Date(p.expires).toLocaleString()
                          : "Pending"}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          change("care", "approve", {
                            id: p.id,
                            checked: new FormData(e.currentTarget).getAll(
                              "checked",
                            ),
                          });
                        }}
                      >
                        {p.items.map((i) => (
                          <label key={i.id} className="w-full">
                            {pharmacist && !p.approved_at && (
                              <input
                                type="checkbox"
                                required
                                name="checked"
                                value={i.id}
                              />
                            )}{" "}
                            {symbols[i.symbol]} {i.label} · {i.quantity} whole
                            tablet(s) every {i.slot} · {i.food} · {i.days}{" "}
                            day(s)
                          </label>
                        ))}
                        {pharmacist && !p.approved_at && (
                          <button className="primary">
                            I checked every field against the source · Approve
                          </button>
                        )}
                      </form>
                      {pharmacist && p.expires && !p.revoked && (
                        <button
                          onClick={() => change("care", "revoke", { id: p.id })}
                        >
                          Revoke plan
                        </button>
                      )}
                      {pharmacist &&
                        p.expires &&
                        !p.revoked &&
                        Date.parse(p.expires) > Date.now() && (
                          <Counter plan={p} branch={branch} />
                        )}
                    </article>
                  ))}
                </section>
              </div>
            )}
          </>
        )}
      </fieldset>
    </main>
  );
}
