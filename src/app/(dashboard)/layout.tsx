"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, ShoppingCart, Package, Users, BarChart2,
  Archive, UserCog, Settings, LogOut, Menu, X, ChefHat,
  Moon, Sun, Receipt
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Permission } from "@/lib/permissions";

type NavItem = {
  href: string;
  label: string;
  labelML: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission | null; // null = always visible
};

const navItems: NavItem[] = [
  { href: "/",          label: "Dashboard",    labelML: "ഡാഷ്ബോർഡ്",    icon: LayoutDashboard, permission: null },
  { href: "/billing",   label: "Billing",      labelML: "ബില്ലിംഗ്",      icon: ShoppingCart,    permission: "billing" },
  { href: "/bills",     label: "Bill History", labelML: "ബിൽ ചരിത്രം",   icon: Receipt,         permission: "billing" },
  { href: "/customers", label: "Customers",    labelML: "ഉപഭോക്താക്കൾ", icon: Users,           permission: "customers" },
  { href: "/products",  label: "Products",     labelML: "ഉൽപ്പന്നങ്ങൾ",  icon: Package,         permission: "products" },
  { href: "/reports",   label: "Reports",      labelML: "റിപ്പോർട്ടുകൾ", icon: BarChart2,       permission: "reports" },
  { href: "/inventory", label: "Inventory",    labelML: "ഇൻവെന്ററി",     icon: Archive,         permission: "inventory" },
  { href: "/staff",     label: "Staff",        labelML: "ജീവനക്കാർ",     icon: UserCog,         permission: "staff" },
  { href: "/settings",  label: "Settings",     labelML: "ക്രമീകരണങ്ങൾ", icon: Settings,        permission: "settings" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string; effectivePermissions: Permission[] } | null>(null);
  const [lang, setLang] = useState<"en" | "ml">("en");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4 border-b">
        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
          <ChefHat className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-sm leading-tight truncate">Raihan Restaurant</p>
          <p className="text-xs text-muted-foreground">POS System</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems
          .filter((item) => {
            if (!user) return true; // show all until loaded (skeleton)
            if (item.permission === null) return true; // always-visible (Dashboard)
            return user.effectivePermissions?.includes(item.permission) ?? false;
          })
          .map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                  active
                    ? "bg-primary text-white"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{lang === "ml" ? item.labelML : item.label}</span>
              </Link>
            );
          })}
      </nav>

      <div className="p-4 border-t space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
            <span className="text-orange-600 font-bold text-xs">{user?.name?.[0]?.toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" className="flex-1" onClick={() => setLang(l => l === "en" ? "ml" : "en")}>
            {lang === "en" ? "മലയാളം" : "English"}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDark(d => !d)}>
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 border-r flex-col shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-background border-r z-50">
            <Sidebar />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <header className="lg:hidden flex items-center gap-3 px-4 h-14 border-b shrink-0">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </Button>
          <ChefHat className="w-5 h-5 text-primary" />
          <span className="font-semibold text-sm">Raihan Restaurant</span>
          <div className="ml-auto flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => setDark(d => !d)}>
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
