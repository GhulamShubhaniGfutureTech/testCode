import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { approveCreator, disableCreator, disablePost, enableCreator, enablePost, getAllCreators, getAllPosts, getAllTransactions, getAllUsers, getDashboardStats, rejectCreator } from "../controller/admin.controller";

const router = Router();

const adminOnly = [requireAuth, requireRole("ADMIN")];

router.get("/users", ...adminOnly, getAllUsers);

router.get("/creators", ...adminOnly, getAllCreators);

router.post("/creators/:userId/approve", ...adminOnly, approveCreator);

router.post("/creators/:userId/reject", ...adminOnly, rejectCreator);

router.post("/creators/:userId/disable", ...adminOnly, disableCreator);

router.post("/creators/:userId/enable", ...adminOnly, enableCreator);

router.post("/posts/:postId/disable", ...adminOnly, disablePost);

router.post("/posts/:postId/enable", ...adminOnly, enablePost);

router.get("/posts", ...adminOnly, getAllPosts);

router.get("/transactions", ...adminOnly, getAllTransactions);

router.get("/stats", ...adminOnly, getDashboardStats);

export default router;

