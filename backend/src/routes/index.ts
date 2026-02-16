import { Router } from "express";
import authRoutes from "./auth.routes";
import creatorRoutes from "./creator.routes";
import paymentRoutes from "./payment.routes";
import postRoutes from "./post.routes";
import adminRoutes from "./admin.routes";


export const router = Router();

// API Routes
router.use("/auth", authRoutes);
router.use("/creator", creatorRoutes);
router.use("/payment", paymentRoutes);
router.use("/posts", postRoutes);
router.use("/admin", adminRoutes);
