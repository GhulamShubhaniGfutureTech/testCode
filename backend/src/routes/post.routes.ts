import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { upload } from "../middleware/multer";
import {
  createPost,
  getAllPosts,
  getCreatorPosts,
  getPostById,
  getPersonalizedFeed,
  getDiscoverFeed,
  getMyPosts,
} from "../controller/post.controller";

const router = Router();

// Create a post (Creator only, must be approved)
router.post(
  "/",
  requireAuth,
  requireRole("CREATOR"),
  upload.single("media"),
  createPost
);

// Get personalized feed - posts from subscribed creators
router.get("/feed", requireAuth, getPersonalizedFeed);

// Get discover feed - all public posts from approved creators
router.get("/discover", requireAuth, getDiscoverFeed);

// Get my posts - for creators to see their own posts
router.get("/my", requireAuth, requireRole("CREATOR"), getMyPosts);

// Get all posts (legacy - for backwards compatibility)
router.get("/", requireAuth, getAllPosts);

// Get posts by a specific creator
router.get("/creator/:creatorId", requireAuth, getCreatorPosts);

// Get a single post by ID
router.get("/:id", requireAuth, getPostById);

export default router;
