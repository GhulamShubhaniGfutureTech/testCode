import { Router, Response } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { publishEvent } from "../services/ably.service";


const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        creator: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

const getAllCreators = async (req: AuthRequest, res: Response) => {
  try {
    const creators = await prisma.creator.findMany({
      include: {
        user: {
          select: { id: true, email: true, createdAt: true },
        },
      },
      orderBy: { user: { createdAt: "desc" } },
    });
    res.json(creators);
  } catch (error) {
    console.error("Error fetching creators:", error);
    res.status(500).json({ message: "Failed to fetch creators" });
  }
};

const approveCreator = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const creator = await prisma.creator.update({
      where: { userId },
      data: { verificationStatus: "APPROVED" },
      include: {
        user: { select: { email: true } },
      },
    });

    // Publish real-time event
    await publishEvent("admin", "creator-approved", {
      userId,
      email: creator.user.email,
    });

    res.json({ message: "Creator approved", creator });
  } catch (error) {
    console.error("Error approving creator:", error);
    res.status(500).json({ message: "Failed to approve creator" });
  }
};

const rejectCreator =  async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const creator = await prisma.creator.update({
      where: { userId },
      data: { verificationStatus: "REJECTED" },
      include: {
        user: { select: { email: true } },
      },
    });

    // Publish real-time event
    await publishEvent("admin", "creator-rejected", {
      userId,
      email: creator.user.email,
    });

    res.json({ message: "Creator rejected", creator });
  } catch (error) {
    console.error("Error rejecting creator:", error);
    res.status(500).json({ message: "Failed to reject creator" });
  }
};

const disableCreator = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const creator = await prisma.creator.update({
      where: { userId },
      data: { disabled: true },
    });

    await publishEvent("admin", "creator-disabled", { userId });

    res.json({ message: "Creator disabled", creator });
  } catch (error) {
    console.error("Error disabling creator:", error);
    res.status(500).json({ message: "Failed to disable creator" });
  }
};

const enableCreator = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const creator = await prisma.creator.update({
      where: { userId },
      data: { disabled: false },
    });

    res.json({ message: "Creator enabled", creator });
  } catch (error) {
    console.error("Error enabling creator:", error);
    res.status(500).json({ message: "Failed to enable creator" });
  }
};

const disablePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;

    const post = await prisma.post.update({
      where: { id: postId },
      data: { disabled: true },
    });

    await publishEvent("admin", "post-disabled", { postId });

    res.json({ message: "Post disabled", post });
  } catch (error) {
    console.error("Error disabling post:", error);
    res.status(500).json({ message: "Failed to disable post" });
  }
};

const enablePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;

    const post = await prisma.post.update({
      where: { id: postId },
      data: { disabled: false },
    });

    res.json({ message: "Post enabled", post });
  } catch (error) {
    console.error("Error enabling post:", error);
    res.status(500).json({ message: "Failed to enable post" });
  }
};

const getAllPosts = async (req: AuthRequest, res: Response) => {
  try {
    const posts = await prisma.post.findMany({
      include: {
        creator: {
          include: {
            user: { select: { id: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(posts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
};

const getAllTransactions = async (req: AuthRequest, res: Response) => {
  try {
    const transactions = await prisma.ledgerEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100, // Limit to last 100
    });

    // Enrich with user info
    const userIds = [...new Set(transactions.map((t) => t.userId))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, email: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const enrichedTransactions = transactions.map((t) => ({
      ...t,
      user: userMap.get(t.userId),
    }));

    res.json(enrichedTransactions);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
};

const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    const [totalUsers, totalCreators, totalPosts, totalTransactions, pendingCreators] =
      await Promise.all([
        prisma.user.count(),
        prisma.creator.count(),
        prisma.post.count(),
        prisma.ledgerEntry.count(),
        prisma.creator.count({ where: { verificationStatus: "PENDING" } }),
      ]);

    const totalRevenue = await prisma.ledgerEntry.aggregate({
      _sum: { amountCents: true },
    });

    res.json({
      totalUsers,
      totalCreators,
      totalPosts,
      totalTransactions,
      pendingCreators,
      totalRevenueCents: totalRevenue._sum.amountCents || 0,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({ message: "Failed to fetch stats" });
  }
};

export {getAllUsers,getAllCreators,approveCreator,rejectCreator, disableCreator, enableCreator, disablePost, enablePost, getAllPosts, getAllTransactions, getDashboardStats };

