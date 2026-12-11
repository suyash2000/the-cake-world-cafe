export type UserRole = "CUSTOMER" | "ADMIN";
export type OrderType = "DINE_IN" | "TAKEAWAY" | "HOME_DELIVERY";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentMethodType =
  | "UPI_INTENT"
  | "UPI_COLLECT"
  | "UPI_QR"
  | "CARD"
  | "CASH_AT_COUNTER";

export type PaymentStatus =
  | "CREATED"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export type TableZone = "INDOOR" | "OUTDOOR" | "WINDOW" | "COUPLE" | "FAMILY";
export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SEATED"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED";

export interface CustomizationOption {
  label: string;
  priceDeltaInr: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  required?: boolean;
  multiSelect?: boolean;
  options: CustomizationOption[];
}

export interface MenuCategoryDTO {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  sortOrder: number;
}

export interface MenuItemDTO {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  slug: string;
  name: string;
  description: string;
  priceInr: number;
  imageUrl: string;
  isVeg: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isAvailable: boolean;
  rating: number;
  reviewCount: number;
  prepTimeMins: number;
  customizations: CustomizationGroup[];
}

export interface SelectedCustomization {
  groupName: string;
  selectedOptions: { label: string; priceDeltaInr: number }[];
}

export interface CartItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  unitPriceInr: number;
  quantity: number;
  customizations: SelectedCustomization[];
  customizationExtraInr: number;
  notes?: string;
}

export interface AddressDTO {
  id: string;
  userId: string;
  label: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  pincode: string;
  isDefault: boolean;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  loyaltyPoints: number;
  birthday?: string | null;
  avatarUrl?: string | null;
  addresses?: AddressDTO[];
  createdAt: string;
}

export interface CafeTableDTO {
  id: string;
  tableNumber: string;
  label: string;
  zone: TableZone;
  capacity: number;
  posX: number;
  posY: number;
  isActive: boolean;
  isAvailableForSlot?: boolean;
}

export interface ReservationDTO {
  id: string;
  bookingCode: string;
  userId?: string | null;
  tableId: string;
  tableNumber?: string;
  tableLabel?: string;
  customerName: string;
  mobile: string;
  email: string;
  bookingDate: string;
  bookingTime: string;
  durationMins: number;
  guestCount: number;
  tablePreference: TableZone;
  specialRequests?: string | null;
  status: ReservationStatus;
  qrPayload: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponDTO {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr?: number | null;
  isBirthdayOnly: boolean;
  isActive: boolean;
  validUntil?: string | null;
}

export interface OrderItemDTO {
  id: string;
  menuItemId: string;
  name: string;
  unitPriceInr: number;
  quantity: number;
  customizations?: SelectedCustomization[];
  customizationExtra: number;
  lineTotalInr: number;
}

export interface PaymentTransactionDTO {
  id: string;
  orderId: string;
  userId?: string | null;
  provider: string;
  method: PaymentMethodType;
  upiApp?: string | null;
  upiVpa?: string | null;
  gatewayOrderId: string;
  gatewayPaymentId?: string | null;
  gatewayQrId?: string | null;
  qrImageUrl?: string | null;
  upiIntentUrl?: string | null;
  amountInr: number;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  idempotencyKey: string;
  failureReason?: string | null;
  verifiedAt?: string | null;
  refunds?: {
    id: string;
    gatewayRefundId?: string | null;
    amountInr: number;
    reason: string;
    status: string;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderDTO {
  id: string;
  orderCode: string;
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  orderType: OrderType;
  tableNumber?: string | null;
  deliveryAddress?: Partial<AddressDTO> | null;
  pickupTime?: string | null;
  cookingInstructions?: string | null;
  couponCode?: string | null;
  loyaltyPointsUsed: number;
  loyaltyPointsEarned: number;
  subtotalInr: number;
  discountInr: number;
  taxInr: number;
  deliveryFeeInr: number;
  totalAmountInr: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  items: OrderItemDTO[];
  transactions?: PaymentTransactionDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  isVerified: boolean;
  menuItemId?: string | null;
  createdAt: string;
}

export interface NotificationLogDTO {
  id: string;
  userId?: string | null;
  recipient: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP" | "IN_APP";
  eventType: string;
  title: string;
  message: string;
  status: string;
  createdAt: string;
}
