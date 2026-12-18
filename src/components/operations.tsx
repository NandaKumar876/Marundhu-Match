"use client";
import { useState } from "react";
import { request, type Plan } from "@/lib/workspace";

type Trial = {
  tier: string;
  trial_end: string;
  status: string;
  versions: number;
  external_id?: string;
  payments: { id: string; amount: number }[];
};
type Stats = {
  departments: { id: string; name: string }[];
  followups: number;
  escalations: number;
};
export default function Operations({
  branch,
  position,
  plans,
}: {
  branch: string;
  position: string;
  plans: Plan[];
}) {
  const [trial, show] = useState<Trial>();
  const [stats, list] = useState<Stats>();
  const [note, status] = useState("");
  const [busy, lock] = useState(false);
  const admin = position === "organisation_admin";
  async function run(op: string, data: object = {}) {
    lock(true);
    status("");
    try {
      const result = await request<Trial | Stats | string>("billing", op, {
        branch,
        ...data,
      });
      if (op === "checkout" && typeof result === "string")
        location.assign(result);
      else if (op === "status") show(result as Trial);
      else if (op === "hospital") list(result as Stats);
      else list(await request<Stats>("billing", "hospital", { branch }));
    } catch {
      status("Unavailable. Check permissions and test configuration.");
    } finally {
      lock(false);
    }
  }
  return (
    <section>
      <fieldset disabled={busy}>
        {admin && (
          <details>
            <summary>Subscription · test mode</summary>
            <button onClick={() => run("status")}>
              Start or view 14-day trial
            </button>
            {trial && (
              <>
                <p>
                  {trial.tier || "Training"} · {trial.status} · Trial ends{" "}
                  {new Date(trial.trial_end).toLocaleDateString()} ·{" "}
                  {trial.versions} prescription versions
                </p>
                {!trial.external_id &&
                  ["starter", "professional", "premium"].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => run("checkout", { tier })}
                    >
                      Test checkout · {tier}
                    </button>
                  ))}
                {trial.payments.map((p) => (
                  <p key={p.id}>
                    {p.id} · ₹{p.amount / 100} test payment
                  </p>
                ))}
              </>
            )}
          </details>
        )}
        <details>
          <summary>Hospital follow-up</summary>
          <button onClick={() => run("hospital")}>Load hospital report</button>
          {stats && (
            <>
              <p>
                {stats.followups} follow-up entries · {stats.escalations}{" "}
                escalations
              </p>
              {admin || position === "hospital_admin" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      "department",
                      Object.fromEntries(new FormData(e.currentTarget)),
                    );
                  }}
                >
                  <input
                    name="name"
                    required
                    aria-label="Department"
                    placeholder="Department"
                  />
                  <button>Add department</button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      "followup",
                      Object.fromEntries(new FormData(e.currentTarget)),
                    );
                  }}
                >
                  <select required name="department" aria-label="Department">
                    {stats.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select required name="version" aria-label="Discharge plan">
                    {plans
                      .filter((p) => p.approved_at && !p.revoked)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.alias} · v{p.revision}
                        </option>
                      ))}
                  </select>
                  <select name="outcome" aria-label="Outcome">
                    <option>requested</option>
                    <option>contacted</option>
                    <option>escalated</option>
                  </select>
                  <button>Record follow-up</button>
                </form>
              )}
            </>
          )}
        </details>
        <p role="status">{note}</p>
      </fieldset>
    </section>
  );
}
