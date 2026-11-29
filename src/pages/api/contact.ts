import type { APIRoute } from "astro";
import { Resend } from "resend";

// On-demand route: the Vercel adapter deploys this as a function.
export const prerender = false;

const TO = "irfan.amar17@gmail.com";

// Basic rate limit: per-IP, in-memory. Fluid Compute reuses instances so
// this catches bursts; durable limiting across instances needs a store
// (Vercel KV / Upstash) — flagged for hardening.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = clientAddress || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return json(429, { error: "Too many requests." });
  recent.push(now);
  hits.set(ip, recent);

  let data: Record<string, string>;
  try {
    data = await request.json();
  } catch {
    return json(400, { error: "Bad request." });
  }

  // Honeypot: a hidden field real people never fill. If present, accept
  // silently without sending.
  if (data.company) return json(200, { ok: true });

  const name = (data.name ?? "").trim();
  const email = (data.email ?? "").trim();
  if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return json(400, { error: "Name and a valid email are required." });
  }

  const key = process.env.RESEND_API_KEY ?? import.meta.env.RESEND_API_KEY;
  if (!key) return json(500, { error: "Email is not configured." });

  // Topic and message are optional: never required, never validated.
  const topic = String(data.topic ?? "").trim();
  const message = String(data.message ?? "");
  const lines = [`Name: ${name}`, `Email: ${email}`, `Topic: ${topic}`, `Message: ${message}`];
  // One line only: a header must not carry a line break from a field.
  const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ");

  try {
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      // onboarding@resend.dev works without domain verification while the
      // recipient is the Resend account owner; swap for a verified domain
      // sender before launch.
      from: "Portfolio <onboarding@resend.dev>",
      to: TO,
      replyTo: email,
      subject: `${oneLine(topic || "Message")} — ${oneLine(name)}`,
      text: lines.join("\n"),
    });
    if (error) return json(502, { error: "That did not send." });
  } catch {
    return json(502, { error: "That did not send." });
  }

  return json(200, { ok: true });
};
