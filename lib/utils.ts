import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount)

export function getCategoryName(category: { id: string; name: string } | string | null): string {
  if (!category) return ""
  if (typeof category === "object" && category !== null) return category.name
  return category
}

export function generatePaymentCode(orderTotal: number, orderId: string): { uniqueCode: number; transferAmount: number } {
  const hash = orderId.replace(/-/g, "").split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const uniqueCode = (hash % 900) + 100
  return { uniqueCode, transferAmount: orderTotal + uniqueCode }
}