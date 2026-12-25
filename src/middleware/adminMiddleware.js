import { normalizeRole } from "../utils/roles.js";

export const requireRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
  return (req, res, next) => {
    const userRole = normalizeRole(req.role);
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        message: "You do not have permission to perform this action",
      });
    }
    next();
  };
};

const adminMiddleware = requireRoles("ADMIN");

export default adminMiddleware;
