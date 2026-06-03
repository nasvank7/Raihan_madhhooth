export type Role = "SUPER_ADMIN" | "MANAGER" | "CASHIER";
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "SPLIT";
export type BillStatus = "PAID" | "CANCELLED" | "REFUNDED";
export type DiscountType = "PERCENTAGE" | "FIXED";
export type GSTType = "INCLUSIVE" | "EXCLUSIVE";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  rate: number;
  amount: number;
  gstPercent: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
}

export interface BillSummary {
  items: CartItem[];
  subtotal: number;
  discountType?: DiscountType;
  discountValue: number;
  discountAmount: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  roundOff: number;
  grandTotal: number;
}

export interface Product {
  id: string;
  name: string;
  nameML?: string | null;
  price: number;
  gstPercent: number;
  gstInclusive: boolean;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
  image?: string | null;
  sku?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
}

export interface Bill {
  id: string;
  billNumber: string;
  date: string;
  customerName?: string | null;
  customerMobile?: string | null;
  cashier: { name: string };
  items: BillItem[];
  subtotal: number;
  discountAmount: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  roundOff: number;
  grandTotal: number;
  paymentMethod: string;
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  status: string;
  tokenNumber?: number | null;
}

export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  rate: number;
  amount: number;
  gstPercent: number;
  gstAmount: number;
}

export interface DashboardStats {
  today: { revenue: number; bills: number };
  week: { revenue: number; bills: number };
  month: { revenue: number; bills: number };
  year: { revenue: number; bills: number };
  avgBillValue: number;
  totalGst: number;
  topProducts: { name: string; quantity: number; revenue: number }[];
  revenueChart: { date: string; revenue: number; bills: number }[];
}

export interface Settings {
  restaurant_name: string;
  address: string;
  phone: string;
  gst_number: string;
  upi_id: string;
  currency: string;
  default_gst: string;
  gst_type: string;
  thermal_printer: string;
  thank_you_message: string;
  bill_prefix: string;
  token_prefix: string;
  whatsapp_number: string;
}
