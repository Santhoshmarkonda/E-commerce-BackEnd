export const ROLES = {
  CUSTOMER: "CUSTOMER",
  STAFF: "STAFF",
  ADMIN: "ADMIN",
};

export const normalizeRole = (role) => {
  if (!role || typeof role !== "string") return ROLES.CUSTOMER;
  const upper = role.trim().toUpperCase();
  if (upper === "ADMIN") return ROLES.ADMIN;
  if (upper === "STAFF") return ROLES.STAFF;
  if (upper === "CUSTOMER" || upper === "USER") return ROLES.CUSTOMER;
  return ROLES.CUSTOMER;
};

export const isStaffOrAdmin = (role) => {
  const normalized = normalizeRole(role);
  return normalized === ROLES.STAFF || normalized === ROLES.ADMIN;
};

export const isAdmin = (role) => normalizeRole(role) === ROLES.ADMIN;
