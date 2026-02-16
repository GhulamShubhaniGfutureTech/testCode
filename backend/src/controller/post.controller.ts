import { Response } from "express";
import { prisma } from "../db";
import { AuthRequest } from "../middleware/auth.middleware";
import { publishEvent } from "../services/ably.service";

// Create a post (Creator only, must be approved)
const createPost = async (req: AuthRequest, res: Response) => {
    try {
      const { type, priceCents, text } = req.body;
      const userId = req.user.id;

      // Check if creator is approved
      const creator = await prisma.creator.findUnique({
        where: { userId },
      });

      if (!creator || creator.verificationStatus !== "APPROVED") {
        return res.status(403).json({ message: "Creator not approved" });
      }

      if (creator.disabled) {
        return res.status(403).json({ message: "Creator account is disabled" });
      }

      const mediaUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const post = await prisma.post.create({
        data: {
          creatorId: userId,
          type: type || "PUBLIC",
          priceCents: type === "PPV" ? parseInt(priceCents) || 0 : null,
          mediaUrl: mediaUrl || "",
          text: text || "",
        },
      });

      // Publish real-time event for new post
      await publishEvent("posts", "new-post", {
        postId: post.id,
        creatorId: userId,
        type: post.type,
      });

      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  };

const getAllPosts = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    console.log(userId,"userId");
    

    const posts = await prisma.post.findMany({
      where: { disabled: false },
      orderBy: { createdAt: "desc" },
      include: {
        creator: {
          include: {
            user: {
              select: { id: true, email: true },
            },
          },
        },
      },
    });
    console.log(posts, "posts");
    
    // Get user's subscriptions and unlocks
    const subscriptions = await prisma.subscription.findMany({
      where: { fanId: userId, active: true },
    });
    const subscribedCreators = new Set(subscriptions.map((s) => s.creatorId));

    const unlocks = await prisma.pPVUnlock.findMany({
      where: { fanId: userId },
    });
    const unlockedPosts = new Set(unlocks.map((u) => u.postId));

    // Filter and transform posts based on access
    const transformedPosts = posts.map((post) => {
      const isOwner = post.creatorId === userId;
      const isSubscribed = subscribedCreators.has(post.creatorId);
      const isUnlocked = unlockedPosts.has(post.id);

      let hasAccess = false;
      if (post.type === "PUBLIC") hasAccess = true;
      if (post.type === "SUBSCRIBER" && (isOwner || isSubscribed)) hasAccess = true;
      if (post.type === "PPV" && (isOwner || isUnlocked)) hasAccess = true;

      return {
        ...post,
        mediaUrl: hasAccess ? post.mediaUrl : null,
        text: hasAccess ? post.text : "[Content locked]",
        hasAccess,
        isOwner,
      };
    });

    res.json(transformedPosts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
};

const getPostById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        creator: {
          include: {
            user: {
              select: { id: true, email: true },
            },
          },
        },
      },
    });

    if (!post || post.disabled) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Check access
    const isOwner = post.creatorId === userId;
    let hasAccess = isOwner || post.type === "PUBLIC";

    if (post.type === "SUBSCRIBER" && !isOwner) {
      const subscription = await prisma.subscription.findUnique({
        where: {
          fanId_creatorId: { fanId: userId, creatorId: post.creatorId },
        },
      });
      hasAccess = subscription?.active || false;
    }

    if (post.type === "PPV" && !isOwner) {
      const unlock = await prisma.pPVUnlock.findUnique({
        where: {
          fanId_postId: { fanId: userId, postId: id },
        },
      });
      hasAccess = !!unlock;
    }

    res.json({
      ...post,
      mediaUrl: hasAccess ? post.mediaUrl : null,
      text: hasAccess ? post.text : "[Content locked]",
      hasAccess,
      isOwner,
    });
  } catch (error) {
    console.error("Error fetching post:", error);
    res.status(500).json({ message: "Failed to fetch post" });
  }
};

const getCreatorPosts = async (req: AuthRequest, res: Response) => {
  try {
    const { creatorId } = req.params;
    const userId = req.user.id;

    const posts = await prisma.post.findMany({
      where: { creatorId, disabled: false },
      orderBy: { createdAt: "desc" },
    });

    // Check subscription status
    const subscription = await prisma.subscription.findUnique({
      where: {
        fanId_creatorId: { fanId: userId, creatorId },
      },
    });
    const isSubscribed = subscription?.active || false;

    // Get unlocked posts
    const unlocks = await prisma.pPVUnlock.findMany({
      where: { fanId: userId },
    });
    const unlockedPosts = new Set(unlocks.map((u) => u.postId));

    const transformedPosts = posts.map((post) => {
      const isOwner = post.creatorId === userId;

      let hasAccess = false;
      if (post.type === "PUBLIC") hasAccess = true;
      if (post.type === "SUBSCRIBER" && (isOwner || isSubscribed)) hasAccess = true;
      if (post.type === "PPV" && (isOwner || unlockedPosts.has(post.id))) hasAccess = true;

      return {
        ...post,
        mediaUrl: hasAccess ? post.mediaUrl : null,
        text: hasAccess ? post.text : "[Content locked]",
        hasAccess,
        isOwner,
      };
    });

    res.json(transformedPosts);
  } catch (error) {
    console.error("Error fetching creator posts:", error);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
};

// Get personalized feed - posts from subscribed creators + your own posts
const getPersonalizedFeed = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    console.log("[Feed] User ID:", userId);

    // Get user's active subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: { fanId: userId, active: true },
    });
    const subscribedCreatorIds = subscriptions.map((s) => s.creatorId);
    console.log("[Feed] Subscribed to:", subscribedCreatorIds);

    // If user is a creator, include their own posts
    const creator = await prisma.creator.findUnique({ where: { userId } });
    console.log("[Feed] User is creator:", !!creator);
    
    if (creator) {
      subscribedCreatorIds.push(userId);
    }

    if (subscribedCreatorIds.length === 0) {
      console.log("[Feed] No subscriptions and not a creator, returning empty");
      return res.json([]);
    }

    // Get posts from subscribed creators (simpler query)
    const posts = await prisma.post.findMany({
      where: {
        creatorId: { in: subscribedCreatorIds },
        disabled: false,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        creator: {
          include: {
            user: { select: { id: true, email: true } },
          },
        },
      },
    });

    console.log("[Feed] Found posts:", posts.length);

    // Filter out posts from disabled or unapproved creators (except own posts)
    const filteredPosts = posts.filter((post) => {
      // Always show your own posts
      if (post.creatorId === userId) return true;
      // For others, check if approved and not disabled
      return post.creator.verificationStatus === "APPROVED" && !post.creator.disabled;
    });

    console.log("[Feed] After filtering:", filteredPosts.length);

    // Get user's PPV unlocks
    const unlocks = await prisma.pPVUnlock.findMany({
      where: { fanId: userId },
    });
    const unlockedPosts = new Set(unlocks.map((u) => u.postId));

    // Transform posts with access control
    const transformedPosts = filteredPosts.map((post) => {
      const isOwner = post.creatorId === userId;
      const isSubscribed = subscribedCreatorIds.includes(post.creatorId);
      const isUnlocked = unlockedPosts.has(post.id);

      let hasAccess = false;
      if (post.type === "PUBLIC") hasAccess = true;
      if (post.type === "SUBSCRIBER" && (isOwner || isSubscribed)) hasAccess = true;
      if (post.type === "PPV" && (isOwner || isUnlocked)) hasAccess = true;

      return {
        ...post,
        mediaUrl: hasAccess ? post.mediaUrl : null,
        text: hasAccess ? post.text : "[Content locked]",
        hasAccess,
        isOwner,
        isSubscribed,
      };
    });

    res.json(transformedPosts);
  } catch (error) {
    console.error("Error fetching personalized feed:", error);
    res.status(500).json({ message: "Failed to fetch feed" });
  }
};

// Get discover feed - all posts from approved creators (for discovery)
const getDiscoverFeed = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;
    console.log("[Discover] User ID:", userId);

    // Get all non-disabled posts
    const posts = await prisma.post.findMany({
      where: {
        disabled: false,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        creator: {
          include: {
            user: { select: { id: true, email: true } },
          },
        },
      },
    });

    console.log("[Discover] Total posts found:", posts.length);

    // Filter to only show posts from approved, non-disabled creators
    const filteredPosts = posts.filter((post) => {
      return post.creator.verificationStatus === "APPROVED" && !post.creator.disabled;
    });

    console.log("[Discover] After filtering approved creators:", filteredPosts.length);

    // Get user's subscriptions and unlocks
    const subscriptions = await prisma.subscription.findMany({
      where: { fanId: userId, active: true },
    });
    const subscribedCreators = new Set(subscriptions.map((s) => s.creatorId));

    const unlocks = await prisma.pPVUnlock.findMany({
      where: { fanId: userId },
    });
    const unlockedPosts = new Set(unlocks.map((u) => u.postId));

    // Transform posts with access control
    const transformedPosts = filteredPosts.map((post) => {
      const isOwner = post.creatorId === userId;
      const isSubscribed = subscribedCreators.has(post.creatorId);
      const isUnlocked = unlockedPosts.has(post.id);

      let hasAccess = false;
      if (post.type === "PUBLIC") hasAccess = true;
      if (post.type === "SUBSCRIBER" && (isOwner || isSubscribed)) hasAccess = true;
      if (post.type === "PPV" && (isOwner || isUnlocked)) hasAccess = true;

      return {
        ...post,
        mediaUrl: hasAccess ? post.mediaUrl : null,
        text: hasAccess ? post.text : "[Content locked]",
        hasAccess,
        isOwner,
        isSubscribed,
      };
    });

    res.json(transformedPosts);
  } catch (error) {
    console.error("Error fetching discover feed:", error);
    res.status(500).json({ message: "Failed to fetch discover feed" });
  }
};

// Get my posts - for creators to see their own posts
const getMyPosts = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user.id;

    // Verify user is a creator
    const creator = await prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      return res.status(403).json({ message: "Not a creator" });
    }

    const posts = await prisma.post.findMany({
      where: { creatorId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            unlocks: true,
          },
        },
      },
    });

    // Get earnings for each PPV post
    const postIds = posts.filter((p) => p.type === "PPV").map((p) => p.id);
    const ppvEarnings = await prisma.ledgerEntry.groupBy({
      by: ["referenceId"],
      where: {
        referenceId: { in: postIds },
        type: "PPV",
        amountCents: { gt: 0 },
      },
      _sum: { amountCents: true },
    });
    const earningsMap = new Map(
      ppvEarnings.map((e) => [e.referenceId, e._sum.amountCents || 0])
    );

    const transformedPosts = posts.map((post) => ({
      ...post,
      hasAccess: true,
      isOwner: true,
      unlockCount: post._count.unlocks,
      earnings: post.type === "PPV" ? earningsMap.get(post.id) || 0 : null,
    }));

    res.json(transformedPosts);
  } catch (error) {
    console.error("Error fetching my posts:", error);
    res.status(500).json({ message: "Failed to fetch posts" });
  }
};

export {
  createPost,
  getAllPosts,
  getPostById,
  getCreatorPosts,
  getPersonalizedFeed,
  getDiscoverFeed,
  getMyPosts,
};

