import jwt from "jsonwebtoken";
import { ApiError } from "./errorHandler.js";

export function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      throw new ApiError(401, "UNAUTHORIZED", "Missing token");
    }
    
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // 建议载荷包含 { id, username, isAdmin }
    req.user = payload;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      next(new ApiError(401, "UNAUTHORIZED", "Invalid token"));
    } else {
      next(err);
    }
  }
}

export function adminRequired(req, res, next) {
  try {
    if (!req.user?.isAdmin) {
      throw new ApiError(403, "FORBIDDEN", "Admin only");
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Optional auth: parse token if present, but don't require it
export function authOptional(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = payload;
      } catch (err) {
        // Token is invalid, but we don't throw error - just proceed without user
        req.user = undefined;
      }
    } else {
      req.user = undefined;
    }

    next();
  } catch (err) {
    next(err);
  }
}
