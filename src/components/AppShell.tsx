import { type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Package, Boxes, ShoppingCart, Users, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SyncStatus } from "@/components/SyncStatus";
import { AICopilot } from "@/components/AICopilot";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/app/dashboard", icon: LayoutDashboard, key: "dashboard" },
  { to: "/app/sales", icon: ShoppingCart, key: "sales" },
  { to: "/app/products", icon: Package, key: "products" },
  { to: "/app/inventory", icon: Boxes, key: "inventory" },
  { to: "/app/customers", icon: Users, key: "customers" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/auth" });
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-card/80 px-4 py-3 backdrop-blur-md">
        <Link to="/app/dashboard">
          <Logo size={32} showWordmark />
        </Link>
        <div className="flex items-center gap-2">
          <SyncStatus />
          <LanguageSwitcher />
          <button
            onClick={handleSignOut}
            aria-label="Se déconnecter"
            className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground transition hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>


      {/* Content */}
      <main className="flex-1 px-4 pb-28 pt-4">{children}</main>

      <AICopilot />

      {/* Bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md">
        <div className="m-3 flex items-center justify-around rounded-2xl border bg-card/90 px-2 py-2 shadow-card backdrop-blur-lg">
          {nav.map((item) => {
            const active = pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-xl transition",
                    active && "bg-gradient-brand text-primary-foreground shadow-soft",
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {t(item.key)}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
