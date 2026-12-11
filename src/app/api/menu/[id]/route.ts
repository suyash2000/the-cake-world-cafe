import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as Record<string, unknown>;
  const db = readDb();
  const idx = db.menuItems.findIndex((i) => i.id === id);
  if (idx < 0) {
    return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  }

  const current = db.menuItems[idx];
  db.menuItems[idx] = {
    ...current,
    name: typeof body.name === "string" ? body.name.trim() : current.name,
    description:
      typeof body.description === "string" ? body.description.trim() : current.description,
    priceInr: typeof body.priceInr === "number" ? Math.max(1, Math.round(body.priceInr)) : current.priceInr,
    imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : current.imageUrl,
    isVeg: typeof body.isVeg === "boolean" ? body.isVeg : current.isVeg,
    isPopular: typeof body.isPopular === "boolean" ? body.isPopular : current.isPopular,
    isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : current.isFeatured,
    isAvailable: typeof body.isAvailable === "boolean" ? body.isAvailable : current.isAvailable,
  };

  if (typeof body.categoryId === "string") {
    const cat = db.categories.find((c) => c.id === body.categoryId);
    if (cat) {
      db.menuItems[idx].categoryId = cat.id;
      db.menuItems[idx].categorySlug = cat.slug;
      db.menuItems[idx].categoryName = cat.name;
    }
  }

  writeDb(db);
  return NextResponse.json({ item: db.menuItems[idx] });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const db = readDb();
  const prevLen = db.menuItems.length;
  db.menuItems = db.menuItems.filter((i) => i.id !== id);
  if (db.menuItems.length === prevLen) {
    return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  }

  writeDb(db);
  return NextResponse.json({ ok: true });
}
