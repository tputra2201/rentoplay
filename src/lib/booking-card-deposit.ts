import type {
  Booking,
  CardEntry,
  CashCategory,
  CashEntry,
  PlayingCard,
} from "./billing-store";

export type BookingCardDepositProblem = "amount" | "shift" | "missing" | "blocked" | "balance";

/** Validasi penerimaan DP reservasi dari saldo Playing Card. */
export function bookingCardDepositProblem({
  shiftOpen,
  card,
  amount,
}: {
  shiftOpen: boolean;
  card?: Pick<PlayingCard, "active" | "balance"> | undefined;
  amount: number;
}): BookingCardDepositProblem | null {
  if (!Number.isFinite(amount) || Math.round(amount) <= 0) return "amount";
  if (!shiftOpen) return "shift";
  if (!card) return "missing";
  if (!card.active) return "blocked";
  if (card.balance + 0.5 < Math.round(amount)) return "balance";
  return null;
}

/**
 * Bangun seluruh catatan DP kartu dari satu snapshot. Pemanggil menuliskan
 * reservasi, saldo, riwayat kartu, dan PAY-IN dalam satu pembaruan state.
 */
export function buildBookingCardDeposit({
  booking,
  card,
  category,
  at,
  actorName,
}: {
  booking: Booking;
  card: PlayingCard;
  category: CashCategory;
  at: number;
  actorName?: string;
}) {
  const amount = Math.round(booking.dpAmount ?? 0);
  const balanceAfter = card.balance - amount;
  const payment = booking.dpPayment?.trim() || "Playing Card";
  const savedBooking: Booking = {
    ...booking,
    dpAmount: amount,
    dpPayment: payment,
    dpCardNumber: card.cardNumber,
  };
  const cardEntry: CardEntry = {
    id: `ce-${booking.id}-dp`,
    cardId: card.id,
    cardNumber: card.cardNumber,
    ...(card.cardCode ? { cardCode: card.cardCode } : {}),
    type: "payment",
    amount: -amount,
    balanceAfter,
    note: `DP reservasi ${booking.customerName}`,
    createdAt: at,
  };
  const cashEntry: CashEntry = {
    id: `cash-${booking.id}-dp`,
    categoryId: category.id,
    categoryName: category.name,
    group: category.group,
    direction: category.direction,
    payout: category.payout,
    ...(category.account ? { account: category.account } : {}),
    source: "booking-dp",
    amount,
    payment,
    note: `DP reservasi ${booking.customerName}`,
    createdAt: at,
    ...(actorName ? { createdBy: actorName } : {}),
  };
  return { booking: savedBooking, balanceAfter, cardEntry, cashEntry };
}
