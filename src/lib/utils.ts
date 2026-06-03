import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function calculateGST(amount: number, gstPercent: number, inclusive: boolean) {
  if (gstPercent === 0) return { base: amount, gst: 0, cgst: 0, sgst: 0 };
  if (inclusive) {
    const base = amount / (1 + gstPercent / 100);
    const gst = amount - base;
    return { base, gst, cgst: gst / 2, sgst: gst / 2 };
  } else {
    const gst = (amount * gstPercent) / 100;
    return { base: amount, gst, cgst: gst / 2, sgst: gst / 2 };
  }
}

export function roundOff(amount: number): { rounded: number; roundOff: number } {
  const rounded = Math.round(amount);
  return { rounded, roundOff: rounded - amount };
}

export async function generateBillNumber(prefix: string = "RR"): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `${prefix}${dateStr}${random}`;
}

export function getPaymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    CASH: "Cash",
    UPI: "UPI",
    CARD: "Card",
    SPLIT: "Split Payment",
  };
  return labels[method] || method;
}
