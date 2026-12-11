import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  SEED_REVIEWS,
  SEED_TABLES,
} from "../src/lib/menu-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Brew & Bliss Café PostgreSQL database...");

  // 1. Seed Demo Customer & Admin Users
  const customerHash = await bcrypt.hash("BlissCustomer@2026", 10);
  const adminHash = await bcrypt.hash("BlissAdmin@2026", 10);

  const customer = await prisma.user.upsert({
    where: { email: "aarav@brewandbliss.in" },
    update: {},
    create: {
      name: "Aarav Sharma",
      email: "aarav@brewandbliss.in",
      phone: "+919876543210",
      passwordHash: customerHash,
      role: "CUSTOMER",
      loyaltyPoints: 340,
      birthday: new Date("1997-12-15T00:00:00.000Z"),
      addresses: {
        create: [
          {
            label: "Home",
            line1: "42, 12th Main Road, HAL 2nd Stage",
            line2: "Indiranagar",
            landmark: "Near Metro Pillar 68",
            city: "Bengaluru",
            pincode: "560038",
            isDefault: true,
          },
        ],
      },
    },
  });

  await prisma.user.upsert({
    where: { email: "admin@brewandbliss.in" },
    update: {},
    create: {
      name: "Meera Kapoor (Owner)",
      email: "admin@brewandbliss.in",
      phone: "+919900112233",
      passwordHash: adminHash,
      role: "ADMIN",
      loyaltyPoints: 0,
    },
  });

  // 2. Seed Menu Categories
  for (const cat of SEED_CATEGORIES) {
    await prisma.menuCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        icon: cat.icon,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: {
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        icon: cat.icon,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
    });
  }

  // 3. Seed Menu Items
  for (const item of SEED_MENU_ITEMS) {
    await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        priceInr: item.priceInr,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        isPopular: item.isPopular,
        isFeatured: item.isFeatured,
        isAvailable: item.isAvailable,
        rating: item.rating,
        reviewCount: item.reviewCount,
        prepTimeMins: item.prepTimeMins,
        customizations: item.customizations as object,
      },
      create: {
        id: item.id,
        categoryId: item.categoryId,
        slug: item.slug,
        name: item.name,
        description: item.description,
        priceInr: item.priceInr,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        isPopular: item.isPopular,
        isFeatured: item.isFeatured,
        isAvailable: item.isAvailable,
        rating: item.rating,
        reviewCount: item.reviewCount,
        prepTimeMins: item.prepTimeMins,
        customizations: item.customizations as object,
      },
    });
  }

  // 4. Seed Café Tables
  for (const tbl of SEED_TABLES) {
    await prisma.cafeTable.upsert({
      where: { tableNumber: tbl.tableNumber },
      update: {
        label: tbl.label,
        zone: tbl.zone,
        capacity: tbl.capacity,
        posX: tbl.posX,
        posY: tbl.posY,
        isActive: tbl.isActive,
      },
      create: {
        id: tbl.id,
        tableNumber: tbl.tableNumber,
        label: tbl.label,
        zone: tbl.zone,
        capacity: tbl.capacity,
        posX: tbl.posX,
        posY: tbl.posY,
        isActive: tbl.isActive,
      },
    });
  }

  // 5. Seed Coupons
  for (const c of SEED_COUPONS) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {
        title: c.title,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderInr: c.minOrderInr,
        maxDiscountInr: c.maxDiscountInr,
        isBirthdayOnly: c.isBirthdayOnly,
        isActive: c.isActive,
      },
      create: {
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderInr: c.minOrderInr,
        maxDiscountInr: c.maxDiscountInr,
        isBirthdayOnly: c.isBirthdayOnly,
        isActive: c.isActive,
      },
    });
  }

  // 6. Seed Reviews
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0) {
    for (const r of SEED_REVIEWS) {
      await prisma.review.create({
        data: {
          authorName: r.authorName,
          rating: r.rating,
          comment: r.comment,
          isVerified: r.isVerified,
          userId: customer.id,
        },
      });
    }
  }

  console.log("Brew & Bliss Café database seeded successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
