import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "all";
  const search = (searchParams.get("search") || "").trim().toLowerCase();
  const vegOnly = searchParams.get("vegOnly") === "true";
  const sort = searchParams.get("sort") || "popular";
  const includeUnavailable = searchParams.get("includeUnavailable") === "true";

  const db = readDb();
  let items = db.menuItems.filter((item) =>
    includeUnavailable ? true : item.isAvailable
  );

  if (category !== "all") {
    items = items.filter((item) => item.categorySlug === category);
  }
  if (vegOnly) {
    items = items.filter((item) => item.isVeg);
  }
  if (search) {
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search) ||
        item.categoryName.toLowerCase().includes(search)
    );
  }

  items = [...items].sort((a, b) => {
    switch (sort) {
      case "price_asc":
        return a.priceInr - b.priceInr;
      case "price_desc":
        return b.priceInr - a.priceInr;
      case "rating":
        return b.rating - a.rating;
      default:
        return Number(b.isPopular) - Number(a.isPopular) || b.reviewCount - a.reviewCount;
    }
  });

  return NextResponse.json({
    categories: db.categories.sort((a, b) => a.sortOrder - b.sortOrder),
    items,
  });
}

const createItemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(80),
  description: z.string().min(5).max(400),
  priceInr: z.number().int().min(1).max(10000),
  imageUrl: z.string().min(1),
  isVeg: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  prepTimeMins: z.number().int().min(1).max(120).default(12),
});

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid menu item." },
        { status: 400 }
      );
    }

    const db = readDb();
    const category = db.categories.find((c) => c.id === parsed.data.categoryId);
    if (!category) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    const slug = `${parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${crypto.randomBytes(2).toString("hex")}`;

    const newItem = {
      id: `item-${crypto.randomBytes(4).toString("hex")}`,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      slug,
      name: parsed.data.name.trim(),
      description: parsed.data.description.trim(),
      priceInr: parsed.data.priceInr,
      imageUrl: parsed.data.imageUrl,
      isVeg: parsed.data.isVeg,
      isPopular: parsed.data.isPopular,
      isFeatured: parsed.data.isFeatured,
      isAvailable: true,
      rating: 4.8,
      reviewCount: 1,
      prepTimeMins: parsed.data.prepTimeMins,
      customizations: [],
    };

    db.menuItems.push(newItem);
    writeDb(db);
    return NextResponse.json({ item: newItem }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create menu item." }, { status: 500 });
  }
}
