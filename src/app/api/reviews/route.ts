import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ reviews: db.reviews });
}

const reviewSchema = z.object({
  authorName: z.string().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(6).max(500),
  menuItemId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review." },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();
    const db = readDb();
    const review = {
      id: `rev-${crypto.randomBytes(4).toString("hex")}`,
      authorName: parsed.data.authorName.trim(),
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
      isVerified: Boolean(session),
      menuItemId: parsed.data.menuItemId ?? null,
      createdAt: new Date().toISOString(),
    };

    db.reviews.unshift(review);

    if (parsed.data.menuItemId) {
      const idx = db.menuItems.findIndex((i) => i.id === parsed.data.menuItemId);
      if (idx >= 0) {
        const item = db.menuItems[idx];
        const newCount = item.reviewCount + 1;
        const newRating =
          Math.round(((item.rating * item.reviewCount + parsed.data.rating) / newCount) * 10) /
          10;
        db.menuItems[idx].reviewCount = newCount;
        db.menuItems[idx].rating = newRating;
      }
    }

    writeDb(db);
    return NextResponse.json({ review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
