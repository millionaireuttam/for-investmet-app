/** Premium plan configuration (shared by client and server). */
export const PREMIUM = {
  name: "For Timepass Premium",
  priceInr: 2000, // one-time payment, in rupees
  features: [
    "Add unlimited stocks to your portfolio",
    "Track real profit & loss on every holding",
    "Multiple purchase lots per stock with average price",
    "Portfolio allocation & daily performance",
    "Backup & restore your portfolio",
  ],
} as const;

export type PremiumState = {
  token: string; // server-signed proof of purchase
  paymentId: string;
  activatedAt: number;
};
