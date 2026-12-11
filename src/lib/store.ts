import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import type {
  AddressDTO,
  CafeTableDTO,
  CouponDTO,
  MenuCategoryDTO,
  MenuItemDTO,
  NotificationLogDTO,
  OrderDTO,
  PaymentTransactionDTO,
  ReservationDTO,
  ReviewDTO,
  UserDTO,
} from "./types";
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  SEED_REVIEWS,
  SEED_TABLES,
} from "./menu-data";

export interface WebhookEventRecord {
  id: string;
  provider: string;
  gatewayEventId: string;
  eventType: string;
  payload: unknown;
  signatureValid: boolean;
  processed: boolean;
  createdAt: string;
}

export interface OtpRecord {
  id: string;
  phone: string;
  codeHash: string;
  expiresAt: string;
  verified: boolean;
  attempts: number;
  createdAt: string;
}

export interface StoredUser extends UserDTO {
  passwordHash?: string | null;
  googleId?: string | null;
  favoriteItemIds: string[];
}

export interface MerchantUpiSettings {
  merchantName: string;
  merchantUpiVpa: string;
  accountHolderName: string;
  bankName: string;
  ifscCode?: string;
}

export function defaultMerchantUpiSettings(): MerchantUpiSettings {
  return {
    merchantName: process.env.MERCHANT_UPI_NAME || "Brew & Bliss Cafe",
    merchantUpiVpa: process.env.MERCHANT_UPI_VPA || "brewandbliss@razorpay",
    accountHolderName: "Brew & Bliss Cafe Hospitality Pvt. Ltd.",
    bankName: "HDFC Bank (Merchant Settlement)",
    ifscCode: "",
  };
}

export interface DatabaseState {
  users: StoredUser[];
  addresses: AddressDTO[];
  categories: MenuCategoryDTO[];
  menuItems: MenuItemDTO[];
  tables: CafeTableDTO[];
  reservations: ReservationDTO[];
  coupons: CouponDTO[];
  orders: OrderDTO[];
  transactions: PaymentTransactionDTO[];
  webhookEvents: WebhookEventRecord[];
  reviews: ReviewDTO[];
  notifications: NotificationLogDTO[];
  otpCodes: OtpRecord[];
  merchantSettings?: MerchantUpiSettings;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "cafe-db.json");

function createInitialState(): DatabaseState {
  const customerHash = bcrypt.hashSync("BlissCustomer@2026", 8);
  const adminHash = bcrypt.hashSync("BlissAdmin@2026", 8);
  const now = new Date().toISOString();

  const todayStr = new Date().toISOString().slice(0, 10);

  return {
    users: [
      {
        id: "user-customer-1",
        name: "Aarav Sharma",
        email: "aarav@brewandbliss.in",
        phone: "+919876543210",
        passwordHash: customerHash,
        role: "CUSTOMER",
        loyaltyPoints: 340,
        birthday: "1997-12-15",
        favoriteItemIds: ["item-cappuccino", "item-cheesecake", "item-cold-coffee"],
        createdAt: now,
      },
      {
        id: "user-admin-1",
        name: "Meera Kapoor (Owner)",
        email: "admin@brewandbliss.in",
        phone: "+919900112233",
        passwordHash: adminHash,
        role: "ADMIN",
        loyaltyPoints: 0,
        favoriteItemIds: [],
        createdAt: now,
      },
    ],
    addresses: [
      {
        id: "addr-1",
        userId: "user-customer-1",
        label: "Home",
        line1: "42, 12th Main Road, HAL 2nd Stage",
        line2: "Indiranagar",
        landmark: "Near Metro Pillar 68",
        city: "Bengaluru",
        pincode: "560038",
        isDefault: true,
      },
    ],
    categories: structuredClone(SEED_CATEGORIES),
    menuItems: structuredClone(SEED_MENU_ITEMS),
    tables: structuredClone(SEED_TABLES),
    reservations: [
      {
        id: "res-demo-1",
        bookingCode: "BBC-RES-8472A1",
        userId: "user-customer-1",
        tableId: "tbl-1",
        tableNumber: "W1",
        tableLabel: "Window Sunbeam 1",
        customerName: "Aarav Sharma",
        mobile: "+919876543210",
        email: "aarav@brewandbliss.in",
        bookingDate: todayStr,
        bookingTime: "19:00",
        durationMins: 90,
        guestCount: 2,
        tablePreference: "WINDOW",
        specialRequests: "Quiet window spot for coffee & dessert",
        status: "CONFIRMED",
        qrPayload: JSON.stringify({
          venue: "Brew & Bliss Café",
          bookingCode: "BBC-RES-8472A1",
          date: todayStr,
          time: "19:00",
          tableNumber: "W1",
        }),
        createdAt: now,
        updatedAt: now,
      },
    ],
    coupons: structuredClone(SEED_COUPONS),
    orders: [
      {
        id: "ord-demo-1",
        orderCode: "BBC-ORD-9104F2",
        userId: "user-customer-1",
        customerName: "Aarav Sharma",
        customerPhone: "+919876543210",
        customerEmail: "aarav@brewandbliss.in",
        orderType: "TAKEAWAY",
        pickupTime: "17:30",
        cookingInstructions: "Extra hot cappuccino please",
        couponCode: "FIRST50",
        loyaltyPointsUsed: 0,
        loyaltyPointsEarned: 21,
        subtotalInr: 567,
        discountInr: 50,
        taxInr: 26,
        deliveryFeeInr: 0,
        totalAmountInr: 543,
        status: "COMPLETED",
        paymentStatus: "PAID",
        items: [
          {
            id: "oi-1",
            menuItemId: "item-cappuccino",
            name: "Cappuccino",
            unitPriceInr: 199,
            quantity: 1,
            customizationExtra: 0,
            lineTotalInr: 199,
          },
          {
            id: "oi-2",
            menuItemId: "item-cheesecake",
            name: "Cheesecake",
            unitPriceInr: 289,
            quantity: 1,
            customizationExtra: 0,
            lineTotalInr: 289,
          },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
    transactions: [
      {
        id: "txn-demo-1",
        orderId: "ord-demo-1",
        userId: "user-customer-1",
        provider: "razorpay",
        method: "UPI_INTENT",
        upiApp: "gpay",
        gatewayOrderId: "order_demo_9104F2",
        gatewayPaymentId: "pay_demo_9104F2",
        amountInr: 543,
        amountPaise: 54300,
        currency: "INR",
        status: "PAID",
        idempotencyKey: "idem_demo_9104F2",
        verifiedAt: now,
        refunds: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    webhookEvents: [],
    reviews: structuredClone(SEED_REVIEWS),
    notifications: [
      {
        id: "notif-demo-1",
        userId: "user-customer-1",
        recipient: "aarav@brewandbliss.in",
        channel: "EMAIL",
        eventType: "BOOKING_CONFIRMED",
        title: "Table W1 Reserved — BBC-RES-8472A1",
        message: "Your Window Sunbeam 1 table for 2 guests is confirmed for 19:00.",
        status: "SENT",
        createdAt: now,
      },
    ],
    otpCodes: [],
    merchantSettings: defaultMerchantUpiSettings(),
  };
}

let memoryState: DatabaseState | null = null;
let lastReadMtimeMs = 0;

function canUseFilesystem(): boolean {
  return process.env.VITEST !== "true";
}

export function readDb(): DatabaseState {
  if (canUseFilesystem()) {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const stat = fs.statSync(DATA_FILE);
        if (!memoryState || stat.mtimeMs > lastReadMtimeMs) {
          const raw = fs.readFileSync(DATA_FILE, "utf-8");
          memoryState = JSON.parse(raw) as DatabaseState;
          lastReadMtimeMs = stat.mtimeMs;
        }
        if (!memoryState.merchantSettings) {
          memoryState.merchantSettings = defaultMerchantUpiSettings();
        }
        return memoryState;
      }
    } catch {
      // Fallback to fresh initial state if file is unreadable
    }
  }

  if (memoryState) {
    if (!memoryState.merchantSettings) {
      memoryState.merchantSettings = defaultMerchantUpiSettings();
    }
    return memoryState;
  }

  memoryState = createInitialState();
  writeDb(memoryState);
  return memoryState;
}

export function writeDb(state: DatabaseState): void {
  memoryState = state;
  if (!canUseFilesystem()) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf-8");
    lastReadMtimeMs = fs.statSync(DATA_FILE).mtimeMs;
  } catch {
    // Non-fatal in read-only environments
  }
}

export function resetDbForTests(): void {
  memoryState = createInitialState();
}

export function sanitizeUser(user: StoredUser, addresses: AddressDTO[] = []): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    loyaltyPoints: user.loyaltyPoints,
    birthday: user.birthday ?? null,
    avatarUrl: user.avatarUrl ?? null,
    addresses,
    createdAt: user.createdAt,
  };
}
