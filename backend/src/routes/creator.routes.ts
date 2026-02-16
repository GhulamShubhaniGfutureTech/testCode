import { Router, Response } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { startVerification, getVerificationUrl, simulateVerificationComplete } from "../services/persona.service";
import { publishUserNotification } from "../services/ably.service";

const router = Router();

// ==========================================
// IMPORTANT: Route order matters in Express!
// Static routes must come BEFORE dynamic routes
// ==========================================

// Get all approved creators (for discovery) - MUST be before /:creatorId
router.get("/", async (req, res: Response) => {
  try {
    console.log("[Creator] Getting all approved creators...");
    const creators = await prisma.creator.findMany({
      where: {
        verificationStatus: "APPROVED",
        disabled: false,
      },
      include: {
        user: {
          select: { id: true, email: true },
        },
        _count: {
          select: {
            posts: { where: { disabled: false } },
            subscribers: { where: { active: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    console.log("[Creator] Found creators:", creators.length);

    res.json(
      creators.map((c) => ({
        userId: c.userId,
        displayName: c.displayName || c.user.email.split("@")[0],
        bio: c.bio,
        avatarUrl: c.avatarUrl,
        subscriptionPrice: c.subscriptionPrice,
        postCount: c._count.posts,
        subscriberCount: c._count.subscribers,
      }))
    );
  } catch (error) {
    console.error("Get creators error:", error);
    res.status(500).json({ message: "Failed to get creators" });
  }
});

// Apply to become a creator
router.post("/apply", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;

    // Check if already a creator
    const existingCreator = await prisma.creator.findUnique({
      where: { userId },
    });

    if (existingCreator) {
      return res.status(400).json({
        message: "Already applied as creator",
        status: existingCreator.verificationStatus,
      });
    }

    // Update user role to CREATOR
    await prisma.user.update({
      where: { id: userId },
      data: { role: "CREATOR" },
    });

    // Create creator record
    const creator = await prisma.creator.create({
      data: {
        userId,
        verificationStatus: "PENDING",
      },
    });

    // Start Persona verification (mocked)
    const inquiry = await startVerification(userId);

    res.json({
      creator,
      verificationUrl: getVerificationUrl(userId),
      inquiryId: inquiry.id,
    });
  } catch (error) {
    console.error("Creator apply error:", error);
    res.status(500).json({ message: "Failed to apply as creator" });
  }
});

// Get creator verification status
router.get("/status", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const creator = await prisma.creator.findUnique({
      where: { userId: req.user.id },
    });

    if (!creator) {
      return res.status(404).json({ message: "Creator not found" });
    }

    res.json({
      verificationStatus: creator.verificationStatus,
      disabled: creator.disabled,
    });
  } catch (error) {
    console.error("Get status error:", error);
    res.status(500).json({ message: "Failed to get status" });
  }
});

// Update creator profile
router.put("/profile", requireAuth, requireRole("CREATOR"), async (req: AuthRequest, res: Response) => {
  try {
    const { displayName, bio, subscriptionPrice } = req.body;

    const creator = await prisma.creator.update({
      where: { userId: req.user.id },
      data: {
        displayName,
        bio,
        subscriptionPrice: subscriptionPrice ? parseInt(subscriptionPrice) : undefined,
      },
    });

    res.json(creator);
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// Get creator profile (own profile)
router.get("/profile", requireAuth, requireRole("CREATOR"), async (req: AuthRequest, res: Response) => {
  try {
    const creator = await prisma.creator.findUnique({
      where: { userId: req.user.id },
      include: {
        user: {
          select: { id: true, email: true },
        },
        _count: {
          select: {
            posts: true,
            subscribers: true,
          },
        },
      },
    });

    if (!creator) {
      return res.status(404).json({ message: "Creator not found" });
    }

    res.json(creator);
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ message: "Failed to get profile" });
  }
});

// Get creator earnings
router.get("/earnings", requireAuth, requireRole("CREATOR"), async (req: AuthRequest, res: Response) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: {
        referenceId: req.user.id,
        type: { in: ["SUBSCRIPTION", "PPV", "TIP"] },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalEarnings = entries.reduce((sum, e) => sum + e.amountCents, 0);

    res.json({
      totalEarnings,
      entries,
    });
  } catch (error) {
    console.error("Get earnings error:", error);
    res.status(500).json({ message: "Failed to get earnings" });
  }
});

// Simulate verification completion (for demo purposes)
router.post("/simulate-verification", requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { approved } = req.body;
    await simulateVerificationComplete(req.user.id, approved !== false);
    res.json({ message: "Verification simulated" });
  } catch (error) {
    console.error("Simulate verification error:", error);
    res.status(500).json({ message: "Failed to simulate verification" });
  }
});

// Get public creator profile by ID - MUST be LAST (catches all other paths)
router.get("/:creatorId", async (req, res: Response) => {
  try {
    const { creatorId } = req.params;
    console.log("[Creator] Getting creator by ID:", creatorId);

    const creator = await prisma.creator.findUnique({
      where: { userId: creatorId },
      include: {
        user: {
          select: { id: true, email: true },
        },
        _count: {
          select: {
            posts: { where: { disabled: false } },
            subscribers: { where: { active: true } },
          },
        },
      },
    });

    if (!creator || creator.disabled) {
      return res.status(404).json({ message: "Creator not found" });
    }

    res.json({
      userId: creator.userId,
      displayName: creator.displayName,
      bio: creator.bio,
      avatarUrl: creator.avatarUrl,
      subscriptionPrice: creator.subscriptionPrice,
      postCount: creator._count.posts,
      subscriberCount: creator._count.subscribers,
    });
  } catch (error) {
    console.error("Get creator error:", error);
    res.status(500).json({ message: "Failed to get creator" });
  }
});

export default router;
