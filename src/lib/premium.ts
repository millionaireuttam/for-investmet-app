/** Premium plan configuration (shared by client and server). */
export const PREMIUM = {
  name: "For Timepass Premium",
  priceInr: 2, // one-time payment, in rupees
  features: [
    "Add unlimited stocks to your portfolio",
    "Track real profit & loss on every holding",
    "Multiple purchase lots per stock with average price",
    "Portfolio allocation & daily performance",
    "Backup & restore your portfolio",
  ],
} as const;

/** Premium status of the logged-in account (verified on the server from Firestore purchases). */
export type PremiumState = {
  premiumSince: string | null;
};

/** What Razorpay Checkout returns after a successful payment. */
export type PaymentResult = {
  orderId: string;
  paymentId: string;
  signature: string;
  amountInr: number;
};
