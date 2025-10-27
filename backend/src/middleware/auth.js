// backend/src/middleware/auth.js
// src/middleware/auth.js

// export function requireAuth(req, res, next) {
//     const auth = req.headers.authorization;
//     if (auth && auth.startsWith("Bearer ")) {
//         const id = Number(auth.split(" ")[1]);
//         req.user = { user_id: id };
//         return next();
//     }
//     const id = req.query.user_id || req.body?.user_id;
//     if (id) {
//         req.user = { user_id: Number(id) };
//         return next();
//     }
//     return res.status(401).json({ error: "Unauthorized" });
// }
// src/middleware/auth.js

// export function requireAuth(req, res, next) {
//     const auth = req.headers.authorization;
//     if (auth && auth.startsWith('Bearer ')) {
//         const id = Number(auth.split(' ')[1]);
//         req.user = { user_id: id };
//         return next();
//     }
//     const id = req.query.user_id || req.body?.user_id;
//     if (id) {
//         req.user = { user_id: Number(id) };
//         return next();
//     }
//     return res.status(401).json({ error: 'Unauthorized' });
// }

//修改之后的但是还没有适配我的其他代码
import jwt from "jsonwebtoken";

export function authRequired(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ code: "UNAUTHORIZED", message: "Missing token" });
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET ?? "default-secret-key");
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