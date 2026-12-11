import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

const addressSchema = z.object({
  label: z.string().min(1).max(30).default("Home"),
  line1: z.string().min(3).max(160),
  line2: z.string().max(120).optional(),
  landmark: z.string().max(120).optional(),
  city: z.string().min(2).max(60).default("Bengaluru"),
  pincode: z.string().regex(/^[0-9]{6}$/, "Enter a valid 6-digit Indian pincode"),
  isDefault: z.boolean().default(false),
});

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid address." },
      { status: 400 }
    );
  }

  const db = readDb();
  if (parsed.data.isDefault) {
    db.addresses.forEach((a) => {
      if (a.userId === session.userId) a.isDefault = false;
    });
  }

  const address = {
    id: `addr-${crypto.randomBytes(4).toString("hex")}`,
    userId: session.userId,
    label: parsed.data.label.trim(),
    line1: parsed.data.line1.trim(),
    line2: parsed.data.line2?.trim() || null,
    landmark: parsed.data.landmark?.trim() || null,
    city: parsed.data.city.trim(),
    pincode: parsed.data.pincode,
    isDefault:
      parsed.data.isDefault ||
      !db.addresses.some((a) => a.userId === session.userId),
  };

  db.addresses.push(address);
  writeDb(db);
  return NextResponse.json({ address }, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const db = readDb();
  db.addresses = db.addresses.filter(
    (a) => !(a.id === id && a.userId === session.userId)
  );
  writeDb(db);
  return NextResponse.json({ ok: true });
}
