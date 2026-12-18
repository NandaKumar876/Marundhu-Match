import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export function verifySignature(
  raw: string,
  signature: string,
  secret: string,
) {
  return (
    !!secret &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(
      Buffer.from(signature, "hex"),
      createHmac("sha256", secret).update(raw).digest(),
    )
  );
}
async function callback(op: string, payload: object) {
  const url = process.env.PILOT_SUPABASE_URL;
  const key = process.env.PILOT_SERVER_SECRET;
  if (
    !url ||
    !key ||
    url === process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.PILOT_MODE !== "synthetic"
  )
    throw Error("Disabled");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await db.rpc("pilot_callback", { op, payload });
  if (error) throw Error("Unable to record subscription");
}
export async function checkout(branch: string, tier: unknown) {
  const id = process.env.RAZORPAY_TEST_KEY_ID;
  const secret = process.env.RAZORPAY_TEST_SECRET;
  const plan =
    process.env[
      "RAZORPAY_PLAN_" +
        z.enum(["starter", "professional", "premium"]).parse(tier).toUpperCase()
    ];
  if (
    !id?.startsWith("rzp_test_") ||
    !secret ||
    !plan ||
    !process.env.PILOT_SERVER_SECRET ||
    !process.env.RAZORPAY_TEST_WEBHOOK_SECRET
  )
    throw Error("Disabled");
  const response = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization:
        "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
    },
    body: JSON.stringify({
      plan_id: plan,
      total_count: 12,
      quantity: 1,
      customer_notify: 0,
    }),
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw Error("Provider unavailable");
  const data = z
    .object({ id: z.string().startsWith("sub_"), short_url: z.url() })
    .parse(await response.json());
  const url = new URL(data.short_url);
  if (
    url.protocol !== "https:" ||
    !["rzp.io", "rzp.io.in", "razorpay.com"].includes(url.hostname)
  )
    throw Error("Unexpected checkout host");
  await callback("bind", { subscription: data.id, tier, branch });
  return data.short_url;
}
export async function record(raw: string) {
  const data = z
    .object({
      event: z.string().startsWith("subscription."),
      created_at: z.number().int(),
      payload: z.object({
        subscription: z.object({
          entity: z.object({ id: z.string(), status: z.string() }),
        }),
        payment: z
          .object({
            entity: z.object({
              id: z.string(),
              amount: z.number().int(),
              currency: z.literal("INR"),
              status: z.string(),
            }),
          })
          .optional(),
      }),
    })
    .parse(JSON.parse(raw));
  const sub = data.payload.subscription.entity;
  const payment = data.payload.payment?.entity;
  await callback("event", {
    subscription: sub.id,
    stamp: data.created_at,
    status: sub.status,
    event: createHmac("sha256", "event-digest").update(raw).digest("hex"),
    payment: payment?.status === "captured" ? payment.id : undefined,
    amount: payment?.amount,
  });
}
