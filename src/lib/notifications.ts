import crypto from "crypto";
import { readDb, writeDb } from "./store";
import type { NotificationLogDTO } from "./types";

export type NotificationEventType =
  | "BOOKING_CONFIRMED"
  | "BOOKING_CANCELLED"
  | "BOOKING_RESCHEDULED"
  | "ORDER_CONFIRMED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "ORDER_PREPARING"
  | "ORDER_READY"
  | "DELIVERY_UPDATE"
  | "REFUND_PROCESSED";

interface SendNotificationInput {
  userId?: string | null;
  email?: string | null;
  phone?: string | null;
  eventType: NotificationEventType;
  title: string;
  message: string;
  channels?: ("EMAIL" | "SMS" | "WHATSAPP" | "IN_APP")[];
}

async function dispatchEmail(to: string, subject: string, text: string): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return "SANDBOX_LOGGED";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Brew & Bliss Café <orders@brewandbliss.in>",
        to: [to],
        subject,
        text,
      }),
    });
    return res.ok ? "SENT" : "PROVIDER_ERROR";
  } catch {
    return "PROVIDER_ERROR";
  }
}

async function dispatchTwilio(
  to: string,
  body: string,
  whatsapp: boolean
): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = whatsapp
    ? process.env.TWILIO_WHATSAPP_NUMBER
    : process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !token || !from) return "SANDBOX_LOGGED";

  try {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const params = new URLSearchParams({
      From: whatsapp ? `whatsapp:${from}` : from,
      To: whatsapp ? `whatsapp:${to}` : to,
      Body: body,
    });
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    return res.ok ? "SENT" : "PROVIDER_ERROR";
  } catch {
    return "PROVIDER_ERROR";
  }
}

export async function sendCustomerNotification(
  input: SendNotificationInput
): Promise<NotificationLogDTO[]> {
  const db = readDb();
  const channels = input.channels ?? ["EMAIL", "SMS", "IN_APP"];
  const createdLogs: NotificationLogDTO[] = [];
  const now = new Date().toISOString();

  for (const channel of channels) {
    let recipient = input.email || input.phone || "customer";
    let status = "SENT";

    if (channel === "EMAIL" && input.email) {
      recipient = input.email;
      status = await dispatchEmail(input.email, input.title, input.message);
    } else if (channel === "SMS" && input.phone) {
      recipient = input.phone;
      status = await dispatchTwilio(input.phone, `${input.title}: ${input.message}`, false);
    } else if (channel === "WHATSAPP" && input.phone) {
      recipient = input.phone;
      status = await dispatchTwilio(input.phone, `${input.title}\n${input.message}`, true);
    }

    const log: NotificationLogDTO = {
      id: `notif-${crypto.randomBytes(4).toString("hex")}`,
      userId: input.userId ?? null,
      recipient,
      channel,
      eventType: input.eventType,
      title: input.title,
      message: input.message,
      status,
      createdAt: now,
    };

    db.notifications.unshift(log);
    createdLogs.push(log);
  }

  // Keep latest 200 notifications in JSON store
  if (db.notifications.length > 200) {
    db.notifications = db.notifications.slice(0, 200);
  }
  writeDb(db);

  return createdLogs;
}
