export type Permission =
  | "billing"
  | "products"
  | "reports"
  | "inventory"
  | "customers"
  | "settings"
  | "staff";

/** What each role gets by default (used when no custom permissions are saved) */
export const ROLE_DEFAULTS: Record<string, Permission[]> = {
  SUPER_ADMIN: ["billing", "products", "reports", "inventory", "customers", "staff", "settings"],
  MANAGER:     ["billing", "customers", "products", "reports", "inventory"],
  CASHIER:     ["billing", "customers"],
};

/** Permissions a SUPER_ADMIN can grant/revoke on other users */
export const GRANTABLE: { key: Permission; label: string; description: string }[] = [
  { key: "billing",   label: "Billing",   description: "Create and manage bills" },
  { key: "customers", label: "Customers", description: "View and manage customers" },
  { key: "products",  label: "Products",  description: "Add / edit / delete products" },
  { key: "inventory", label: "Inventory", description: "Manage stock levels" },
  { key: "reports",   label: "Reports",   description: "View sales reports and analytics" },
  { key: "settings",  label: "Settings",  description: "Change restaurant settings" },
];

/** Resolve what a user can actually access */
export function getEffectivePermissions(role: string, permissionsJson: string): Permission[] {
  if (role === "SUPER_ADMIN") return ROLE_DEFAULTS.SUPER_ADMIN;
  if (!permissionsJson?.trim()) return ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS.CASHIER;
  try {
    return JSON.parse(permissionsJson) as Permission[];
  } catch {
    return ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS.CASHIER;
  }
}

export function can(permissions: Permission[], action: Permission): boolean {
  return permissions.includes(action);
}
