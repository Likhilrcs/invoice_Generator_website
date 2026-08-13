import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { env } from "../config/env.js";

export type AuthPayload = {
  userId: string;
  organizationId: string;
  email: string;
};

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthPayload;
  }
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: "7d" });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    req.auth = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next();
    return;
  }

  try {
    const token = header.slice(7);
    req.auth = jwt.verify(token, env.jwtSecret) as AuthPayload;
  } catch {
    req.auth = undefined;
  }
  next();
}

export function orgId(req: Request): ObjectId {
  return new ObjectId(req.auth!.organizationId);
}

export function userId(req: Request): ObjectId {
  return new ObjectId(req.auth!.userId);
}
