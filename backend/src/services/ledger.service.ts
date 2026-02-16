import { prisma } from "../db";

/**
 * Append-only ledger for transaction tracking
 * This follows the critical requirement of never updating balances directly
 * All transactions are immutable records
 */

export interface LedgerEntryData {
  userId: string;
  type: "SUBSCRIPTION" | "PPV" | "TIP" | "PAYOUT" | "REFUND";
  amountCents: number;
  referenceId: string;
  description?: string;
}

// Add a new ledger entry (append-only)
export async function addLedgerEntry(
  userId: string,
  type: string,
  amountCents: number,
  referenceId: string,
  description?: string
) {
  return prisma.ledgerEntry.create({
    data: {
      userId,
      type,
      amountCents,
      referenceId,
      description,
    },
  });
}

// Get user's balance by summing all ledger entries
export async function getUserBalance(userId: string): Promise<number> {
  const result = await prisma.ledgerEntry.aggregate({
    where: { userId },
    _sum: { amountCents: true },
  });
  return result._sum.amountCents || 0;
}

// Get transaction history for a user
export async function getTransactionHistory(
  userId: string,
  limit = 50,
  offset = 0
) {
  return prisma.ledgerEntry.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: offset,
  });
}

// Get earnings for a creator
export async function getCreatorEarnings(creatorId: string): Promise<{
  total: number;
  subscriptions: number;
  ppv: number;
  tips: number;
}> {
  const entries = await prisma.ledgerEntry.findMany({
    where: {
      userId: creatorId,
      amountCents: { gt: 0 }, // Only positive (incoming) amounts
    },
  });

  const result = {
    total: 0,
    subscriptions: 0,
    ppv: 0,
    tips: 0,
  };

  for (const entry of entries) {
    result.total += entry.amountCents;
    switch (entry.type) {
      case "SUBSCRIPTION":
        result.subscriptions += entry.amountCents;
        break;
      case "PPV":
        result.ppv += entry.amountCents;
        break;
      case "TIP":
        result.tips += entry.amountCents;
        break;
    }
  }

  return result;
}

// Record a payout (for completeness, though not fully implemented)
export async function recordPayout(
  userId: string,
  amountCents: number,
  payoutReference: string
) {
  return addLedgerEntry(
    userId,
    "PAYOUT",
    -amountCents, // Negative because money is leaving
    payoutReference,
    "Payout to creator"
  );
}

export default {
  addLedgerEntry,
  getUserBalance,
  getTransactionHistory,
  getCreatorEarnings,
  recordPayout,
};
