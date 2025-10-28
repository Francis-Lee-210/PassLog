import jwt from "jsonwebtoken";

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ code: "UNAUTHORIZED", message: "Missing token" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // 建议载荷包含 { id, username, isAdmin }
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ code: "UNAUTHORIZED", message: "Invalid token" });
  }
}

export function adminRequired(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ code: "FORBIDDEN", message: "Admin only" });
  }
  next();
}
