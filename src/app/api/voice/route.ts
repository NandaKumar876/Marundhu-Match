import { prompts } from "@/lib/prompts";
import { z } from "zod";

let reset = 0;
let requests = 0;
export async function POST(req: Request) {
  const unavailable = () =>
    Response.json({ error: "Voice unavailable" }, { status: 503 });
  if (
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 512
  )
    return new Response(null, { status: 400 });
  if (Date.now() > reset) {
    reset = Date.now() + 60000;
    requests = 0;
  }
  if (++requests > 60) return new Response(null, { status: 429 });
  try {
    const { prompt } = z
      .strictObject({ prompt: z.string().max(120) })
      .parse(await req.json());
    if (!Object.hasOwn(prompts, prompt))
      return new Response(null, { status: 400 });
    const text = prompts[prompt];
    const headers = {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    };
    if (process.env.DEMO_VOICE_PROVIDER === "sarvam") {
      const key = process.env.SARVAM_API_KEY;
      if (!key) return unavailable();
      const r = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": key,
        },
        body: JSON.stringify({
          text,
          language_code: "ta-IN",
          model: "bulbul:v3",
          output_audio_codec: "mp3",
        }),
        signal: AbortSignal.timeout(18000),
      });
      if (!r.ok) return unavailable();
      const { audios } = z
        .object({ audios: z.array(z.base64()).length(1) })
        .parse(await r.json());
      return new Response(Buffer.from(audios[0], "base64"), { headers });
    }
    const key = process.env.ELEVENLABS_API_KEY,
      voice = process.env.ELEVENLABS_VOICE_ID;
    if (!key || !voice) return unavailable();
    const r = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" +
        encodeURIComponent(voice) +
        "?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          model_id: "eleven_v3",
          language_code: "ta",
        }),
        signal: AbortSignal.timeout(18000),
      },
    );
    return r.ok
      ? new Response(await r.arrayBuffer(), { headers })
      : unavailable();
  } catch {
    return unavailable();
  }
}
