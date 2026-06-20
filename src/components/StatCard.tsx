import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  accent = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  trend?: string;
  accent?: "primary" | "gold";
}) {
  return (
    <Card className="relative overflow-hidden rounded-2xl border-none bg-card p-4 shadow-card">
      <div
        className={cn(
          "mb-3 grid h-10 w-10 place-items-center rounded-xl text-white",
          accent === "primary" ? "bg-gradient-brand" : "bg-gradient-gold",
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-xl font-extrabold tracking-tight">{value}</p>
      {trend && (
        <p className="mt-1 text-xs font-semibold text-primary">{trend}</p>
      )}
      <div
        className={cn(
          "pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-10",
          accent === "primary" ? "bg-primary" : "bg-gold",
        )}
      />
    </Card>
  );
}
