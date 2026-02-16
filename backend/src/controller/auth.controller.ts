import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db";
import { env } from "../env";
import { requireAuth, AuthRequest } from "../middleware/auth.middleware";
import { generateAblyToken } from "../services/ably.service";

const register = async (req: Request, res: Response) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);

    // prevent direct ADMIN creation
    // const userRole = role === "ADMIN" ? "ADMIN" : "CREATOR";
    const userRole = role === "CREATOR" ? "CREATOR" : "FAN";

    const user = await prisma.user.create({
      data: { email, password: hash, role: userRole },
    });

    if (userRole === "CREATOR") {
      await prisma.creator.create({
        data: {
          userId: user.id,
          verificationStatus: "PENDING",
        },
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Registration failed" });
  }
};

const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { creator: true },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        creator: user.creator,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Login failed" });
  }
};

const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        creator: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ message: "Failed to get user" });
  }
};

const getAblyToken = async (req: AuthRequest, res: Response) => {
  try {
    const tokenRequest = await generateAblyToken(req.user.id);
    console.log(tokenRequest, "tokenRequest");
    res.json(tokenRequest);
  } catch (error) {
    console.error("Ably token error:", error);
    res.status(500).json({ message: "Failed to generate real-time token" });
  }
};

export { register, login, getMe, getAblyToken };
