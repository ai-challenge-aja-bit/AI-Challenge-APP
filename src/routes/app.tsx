import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { I18nProvider } from "@/lib/i18n";
import { AppShell } from "@/components/AppShell";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { useRealtimeSync } from "@/hooks/use-data";

export const Route = createFileRoute("/app")({
  ssr: false,
  component: AppLayout,
});

function Guard() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  useRealtimeSync();

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/auth" });
  }, [loading, session, navigate]);

  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!session) return null;

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function AppLayout() {
  return (
    <AuthProvider>
      <I18nProvider>
        <Guard />
        <Toaster position="top-center" richColors />
      </I18nProvider>
    </AuthProvider>
  );
}
