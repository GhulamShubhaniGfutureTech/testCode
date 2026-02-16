import { PrismaClient } from "@prisma/client";
import logger from "./utils/logger.utils";

export const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL
});
export const connectDB = async () => {
  try {
    await prisma.$connect();
    logger.info("✅ Database connected successfully");
  } catch (error) {
    logger.error("❌ Database connection failed", error);
    process.exit(1);
  }
};
