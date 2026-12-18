import { record, verifySignature } from "@/lib/razorpay";
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_TEST_WEBHOOK_SECRET;
  if (
    process.env.PILOT_MODE !== "synthetic" ||
    !process.env.RAZORPAY_TEST_KEY_ID?.startsWith("rzp_test_") ||
    !secret
  )
    return new Response(null, { status: 404 });
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 128000) return new Response(null, { status: 413 });
  const raw = await req.text();
  if (
    !verifySignature(raw, req.headers.get("x-razorpay-signature") || "", secret)
  )
    return new Response(null, { status: 403 });
  try {
    await record(raw);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
