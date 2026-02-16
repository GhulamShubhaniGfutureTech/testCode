import { Router, Response } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth.middleware";
import { addLedgerEntry } from "../services/ledger.service";
import { publishUserNotification, publishCreatorEvent } from "../services/ably.service";

const router = Router();

// Subscribe to a creator (mock CCBill payment)
router.post("/subscribe", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { creatorId } = req.body;
    const fanId = req.user.id;

    // Check if creator exists and is approved
    const creator = await prisma.creator.findUnique({
      where: { userId: creatorId },
      include: { user: { select: { email: true } } },
    });

    if (!creator) {
      return res.status(404).json({ message: "Creator not found" });
    }

    if (creator.verificationStatus !== "APPROVED") {
      return res.status(400).json({ message: "Creator is not approved" });
    }

    if (creator.disabled) {
      return res.status(400).json({ message: "Creator is disabled" });
    }

    // Check if already subscribed
    const existingSubscription = await prisma.subscription.findUnique({
      where: { fanId_creatorId: { fanId, creatorId } },
    });

    if (existingSubscription?.active) {
      return res.status(400).json({ message: "Already subscribed" });
    }

    // Mock CCBill payment processing
    console.log(`[CCBill Mock] Processing subscription payment: $${creator.subscriptionPrice / 100}`);

    // Create or update subscription
    const subscription = await prisma.subscription.upsert({
      where: { fanId_creatorId: { fanId, creatorId } },
      create: { fanId, creatorId, active: true },
      update: { active: true },
    });

    // Add ledger entry for the fan (payment)
    await addLedgerEntry(
      fanId,
      "SUBSCRIPTION",
      -creator.subscriptionPrice,
      creatorId,
      `Subscription to ${creator.displayName || creator.user.email}`
    );

    // Add ledger entry for the creator (revenue)
    await addLedgerEntry(
      creatorId,
      "SUBSCRIPTION",
      creator.subscriptionPrice,
      fanId,
      `New subscriber`
    );

    // Real-time notifications
    await publishUserNotification(fanId, "subscription-success", {
      creatorId,
      creatorName: creator.displayName || creator.user.email,
    });

    await publishCreatorEvent(creatorId, "new-subscriber", {
      fanId,
    });

    res.json({
      success: true,
      subscription,
      amountPaid: creator.subscriptionPrice,
    });
  } catch (error) {
    console.error("Subscribe error:", error);
    res.status(500).json({ message: "Failed to subscribe" });
  }
});

// Unlock PPV content (mock CCBill payment)
router.post("/ppv/unlock", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.body;
    const fanId = req.user.id;

    // Get the post
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        creator: {
          include: { user: { select: { email: true } } },
        },
      },
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.type !== "PPV") {
      return res.status(400).json({ message: "Post is not PPV" });
    }

    if (post.disabled) {
      return res.status(400).json({ message: "Post is disabled" });
    }

    // Check if already unlocked
    const existingUnlock = await prisma.pPVUnlock.findUnique({
      where: { fanId_postId: { fanId, postId } },
    });

    if (existingUnlock) {
      return res.status(400).json({ message: "Already unlocked" });
    }

    const priceCents = post.priceCents || 0;

    // Mock CCBill payment processing
    console.log(`[CCBill Mock] Processing PPV unlock: $${priceCents / 100}`);

    // Create unlock record
    const unlock = await prisma.pPVUnlock.create({
      data: { fanId, postId },
    });

    // Add ledger entry for the fan (payment)
    await addLedgerEntry(
      fanId,
      "PPV",
      -priceCents,
      postId,
      `PPV unlock`
    );

    // Add ledger entry for the creator (revenue)
    await addLedgerEntry(
      post.creatorId,
      "PPV",
      priceCents,
      postId,
      `PPV sale`
    );

    // Real-time notifications
    await publishUserNotification(fanId, "ppv-unlocked", {
      postId,
      creatorId: post.creatorId,
    });

    await publishCreatorEvent(post.creatorId, "ppv-sale", {
      postId,
      fanId,
      amount: priceCents,
    });

    res.json({
      success: true,
      unlock,
      amountPaid: priceCents,
    });
  } catch (error) {
    console.error("PPV unlock error:", error);
    res.status(500).json({ message: "Failed to unlock" });
  }
});

// Cancel subscription
router.post("/unsubscribe", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { creatorId } = req.body;
    const fanId = req.user.id;

    const subscription = await prisma.subscription.update({
      where: { fanId_creatorId: { fanId, creatorId } },
      data: { active: false },
    });

    res.json({ success: true, subscription });
  } catch (error) {
    console.error("Unsubscribe error:", error);
    res.status(500).json({ message: "Failed to unsubscribe" });
  }
});

// Get subscription status
router.get("/subscription/:creatorId", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { creatorId } = req.params;
    const fanId = req.user.id;

    const subscription = await prisma.subscription.findUnique({
      where: { fanId_creatorId: { fanId, creatorId } },
    });

    res.json({
      subscribed: subscription?.active || false,
      subscription,
    });
  } catch (error) {
    console.error("Get subscription error:", error);
    res.status(500).json({ message: "Failed to get subscription" });
  }
});

// Get user's subscriptions
router.get("/subscriptions", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { fanId: req.user.id, active: true },
      include: {
        creator: {
          include: {
            user: { select: { email: true } },
          },
        },
      },
    });

    res.json(subscriptions);
  } catch (error) {
    console.error("Get subscriptions error:", error);
    res.status(500).json({ message: "Failed to get subscriptions" });
  }
});

// Get user's transaction history
router.get("/transactions", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const transactions = await prisma.ledgerEntry.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json(transactions);
  } catch (error) {
    console.error("Get transactions error:", error);
    res.status(500).json({ message: "Failed to get transactions" });
  }
});

export default router;
