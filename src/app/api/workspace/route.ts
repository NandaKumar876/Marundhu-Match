import { checkout } from "@/lib/razorpay";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { z } from "zod";

const requestSchema = z.strictObject({
  area: z.enum([
    "auth",
    "identity",
    "catalogue",
    "care",
    "access",
    "family",
    "audio",
    "billing",
  ]),
  op: z.string().regex(/^[a-z_]{2,32}$/),
  payload: z.record(z.string(), z.unknown()).default({}),
});
const credentials = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
});
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function POST(request: Request) {
  const url = process.env.PILOT_SUPABASE_URL;
  const key = process.env.PILOT_PUBLISHABLE_KEY;
  const origin = process.env.PILOT_ORIGIN;
  if (
    process.env.PILOT_MODE !== "synthetic" ||
    !url ||
    !key ||
    !origin ||
    new URL(url).origin ===
      new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://unused.invalid")
        .origin
  )
    return reply({ error: "Synthetic workspace unavailable" }, 503);
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("content-type") !== "application/json"
  )
    return reply({ error: "Origin denied" }, 403);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 256000)
    return reply({ error: "Request size invalid" }, 413);
  try {
    const { area, op, payload } = requestSchema.parse(await request.json());
    const store = await cookies();
    const db = createServerClient(url, key, {
      cookieOptions: { name: "mm-training" },
      cookies: {
        getAll: () =>
          store.getAll().filter((c) => c.name.startsWith("mm-training")),
        setAll: (values) =>
          values.forEach(({ name, value, options }) =>
            store.set(name, value, {
              ...options,
              path: "/api/workspace",
              httpOnly: true,
              secure: origin.startsWith("https://"),
              sameSite: "strict",
            }),
          ),
      },
    });
    if (area === "auth") {
      if (op === "logout") {
        const { error } = await db.auth.signOut({ scope: "local" });
        return error ? reply({ error: "Sign out failed" }, 503) : reply(null);
      }
      if (op === "recover") {
        const { error } = await db.auth.resetPasswordForEmail(
          z.email().parse(payload.email),
        );
        return error
          ? reply({ error: "Recovery unavailable" }, 400)
          : reply(null);
      }
      const login = credentials.parse(payload);
      if (op === "reset") {
        const { error } = await db.auth.verifyOtp({
          email: login.email,
          token: z
            .string()
            .regex(/^\d{6,10}$/)
            .parse(payload.code),
          type: "recovery",
        });
        if (
          error ||
          (await db.auth.updateUser({ password: login.password })).error
        )
          return reply({ error: "Reset failed" }, 400);
      } else if (op === "signup") {
        const { error } = await db.auth.signUp(login);
        return error
          ? reply({ error: "Registration unavailable" }, 400)
          : reply(null);
      } else if (
        op !== "login" ||
        (await db.auth.signInWithPassword(login)).error
      )
        return reply({ error: "Check login and email confirmation" }, 401);
    }
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user?.email_confirmed_at || user.is_anonymous)
      return reply({ error: "Sign in required" }, 401);
    if (area === "care" && op === "watch") {
      const branch = z.uuid().parse(payload.branch);
      const { data: allowed, error } = await db.rpc("pilot_visible", {
        b: branch,
      });
      if (error || !allowed) return reply({ error: "Access denied" }, 403);
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) return reply({ error: "Sign in required" }, 401);
      await db.realtime.setAuth(session.access_token);
      const channel = db.channel(
        "branch-" + branch + "-" + crypto.randomUUID(),
      );
      let close = () => {};
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          let ended = false;
          const encoder = new TextEncoder();
          function send(value: string) {
            if (!ended) controller.enqueue(encoder.encode(value + "\n"));
          }
          const timer = setTimeout(() => close(), 45000);
          close = () => {
            if (ended) return;
            ended = true;
            clearTimeout(timer);
            request.signal.removeEventListener("abort", close);
            void db
              .removeChannel(channel)
              .finally(() => db.realtime.disconnect());
            try {
              controller.close();
            } catch {
              /* cancelled */
            }
          };
          request.signal.addEventListener("abort", close, { once: true });
          if (request.signal.aborted) {
            close();
            return;
          }
          channel
            .on(
              "postgres_changes",
              {
                event: "*",
                schema: "public",
                table: "pilot_changes",
                filter: "branch=eq." + branch,
              },
              () => send("changed"),
            )
            .subscribe((state) => {
              if (state === "SUBSCRIBED") send("connected");
              else if (["CHANNEL_ERROR", "CLOSED", "TIMED_OUT"].includes(state))
                close();
            });
        },
        cancel() {
          close();
        },
      });
      return new Response(stream, {
        headers: {
          "Cache-Control": "private, no-store, no-transform",
          "Content-Type": "text/plain",
          "X-Accel-Buffering": "no",
        },
      });
    }
    if (area === "billing" && op === "checkout") {
      const branch = z.uuid().parse(payload.branch);
      const { data: status, error } = await db.rpc("pilot_billing", {
        op: "status",
        payload: { branch },
      });
      if (error || !status || status.external_id)
        return reply({ error: "Unavailable or already linked" }, 403);
      return reply(await checkout(branch, payload.tier));
    }
    const { data, error } = await db.rpc(
      "pilot_" + (area === "auth" ? "identity" : area),
      area === "auth" ? { op: "list", payload: {} } : { op, payload },
    );
    return error
      ? reply({ error: "Check permissions, review status and input" }, 403)
      : reply(data);
  } catch (error) {
    return error instanceof z.ZodError || error instanceof SyntaxError
      ? reply(
          {
            error:
              "Invalid input. Use a valid email and at least 12 password characters.",
          },
          400,
        )
      : reply({ error: "Workspace unavailable" }, 503);
  }
}
