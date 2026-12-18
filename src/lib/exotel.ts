import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";

const derive = promisify(scrypt);
const digits = z.string().regex(/^[0-9]{6,10}$/);
export async function hashPin(input: string) {
  const salt = randomBytes(16);
  const derived = (await derive(digits.parse(input), salt, 32)) as Buffer;
  return salt.toString("hex") + "." + derived.toString("hex");
}
export async function checkPin(input: string, record: string) {
  if (
    !digits.safeParse(input).success ||
    !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(record)
  )
    return false;
  const [salt, key] = record.split(".");
  const derived = (await derive(input, Buffer.from(salt, "hex"), 32)) as Buffer;
  return timingSafeEqual(derived, Buffer.from(key, "hex"));
}

// The trusted gateway signs exact raw form bytes. This is not a provider signature.
export function gatherInput(
  body: string,
  timestamp: string,
  signature: string,
  key: string,
  now = Date.now(),
) {
  if (
    key.length < 32 ||
    !/^\d{13}$/.test(timestamp) ||
    Math.abs(now - Number(timestamp)) > 60000 ||
    body.length > 4096 ||
    !/^[0-9a-f]{64}$/.test(signature)
  )
    throw Error("Rejected");
  const mac = createHmac("sha256", key)
    .update(timestamp + "." + body)
    .digest();
  if (!timingSafeEqual(mac, Buffer.from(signature, "hex")))
    throw Error("Rejected");
  const form = new URLSearchParams(body);
  if (
    form.getAll("CallSid").length !== 1 ||
    form.getAll("DigitsPressed").length !== 1
  )
    throw Error("Invalid form");
  return {
    call: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,100}$/)
      .parse(form.get("CallSid")),
    digits: z
      .string()
      .regex(/^\d{1,10}$/)
      .parse(form.get("DigitsPressed")),
  };
}
export function gatherXml(
  action: string,
  approvedPrompt: string,
  numDigits: number,
) {
  const escape = (url: string) => {
    const value = new URL(url);
    if (
      value.protocol !== "https:" ||
      value.username ||
      value.password ||
      value.hash
    )
      throw Error("Expected HTTPS");
    return value.href
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  };
  const count = z.number().int().min(1).max(10).parse(numDigits);
  return (
    '<?xml version="1.0" encoding="UTF-8"?><Response><Gather method="POST" timeout="8" numDigits="' +
    count +
    '" action="' +
    escape(action) +
    '"><Play>' +
    escape(approvedPrompt) +
    "</Play></Gather></Response>"
  );
}
