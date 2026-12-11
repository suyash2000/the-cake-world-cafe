import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to save favorites." }, { status: 401 });
  }

  const body = (await req.json()) as { menuItemId?: string };
  if (!body.menuItemId) {
    return NextResponse.json({ error: "Missing menuItemId" }, { status: 400 });
  }

  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === session.userId);
  if (idx < 0) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const favs = db.users[idx].favoriteItemIds ?? [];
  const exists = favs.includes(body.menuItemId);
  const updated = exists
    ? favs.filter((id) => id !== body.menuItemId)
    : [...favs, body.menuItemId];

  db.users[idx].favoriteItemIds = updated;
  writeDb(db);

  return NextResponse.json({
    favoriteItemIds: updated,
    isFavorite: !exists,
  });
}
