export function formatMoney(amount: number) {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function clampDiscount(discount: number, total: number) {
  if (!Number.isFinite(discount)) return 0;
  return Math.max(0, Math.min(Math.trunc(discount), total));
}

export function cashChange(receivedAmount: number, finalAmount: number) {
  return Math.max(0, Math.trunc(receivedAmount || 0) - finalAmount);
}

export function itemSubtotal(unitPrice: number, quantity: number) {
  return Math.max(0, Math.trunc(unitPrice)) * Math.max(1, Math.trunc(quantity));
}
