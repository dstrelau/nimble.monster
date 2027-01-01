import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { recordKoFiPayment } from "@/lib/services/support";
import { parseDollars } from "@/lib/support";

const notification = z.object({
  verification_token: z.string(),
  type: z.string(),
});

const payment = z.object({
  message_id: z.string().min(1).max(100),
  kofi_transaction_id: z.string().min(1).max(100),
  timestamp: z.iso.datetime({ offset: true }),
  amount: z.string(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  is_subscription_payment: z.boolean().nullish(),
});

export async function POST(request: Request) {
  const token = process.env.KOFI_WEBHOOK_TOKEN;
  if (!token) return new Response(null, { status: 503 });
  if (
    request.headers.get("content-type")?.split(";", 1)[0] !==
    "application/x-www-form-urlencoded"
  ) {
    return new Response(null, { status: 415 });
  }

  let payload: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    const decoder = new TextDecoder();
    let size = 0;
    let body = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32_768) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    const data = new URLSearchParams(body + decoder.decode()).get("data");
    if (!data) return new Response(null, { status: 400 });
    payload = JSON.parse(data);
  } catch {
    return new Response(null, { status: 400 });
  }

  const event = notification.safeParse(payload);
  if (!event.success) return new Response(null, { status: 400 });
  const actual = Buffer.from(event.data.verification_token);
  const expected = Buffer.from(token);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response(null, { status: 401 });
  }
  if (event.data.type !== "Donation" && event.data.type !== "Subscription") {
    return new Response(null, { status: 200 });
  }

  const parsed = payment.safeParse(payload);
  if (!parsed.success) return new Response(null, { status: 400 });
  const data = parsed.data;
  const amountCents = parseDollars(data.amount);
  if (!amountCents) return new Response(null, { status: 400 });

  // Import the payment without its email or message. Only admins link accounts.
  await recordKoFiPayment({
    id: `kofi:${data.message_id}`,
    reference: data.kofi_transaction_id,
    amountCents,
    currency: data.currency,
    recurring:
      data.is_subscription_payment ?? event.data.type === "Subscription",
    paidAt: new Date(data.timestamp).toISOString(),
  });
  return new Response(null, { status: 200 });
}
