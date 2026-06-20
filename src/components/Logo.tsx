import logo from "@/assets/fere-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  showWordmark = false,
  size = 40,
}: {
  className?: string;
  showWordmark?: boolean;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <img
        src={logo.url}
        alt="FÈRÈ_SÔ — Le Marché Intelligent"
        width={size}
        height={size}
        className="object-contain"
        style={{ width: size, height: size }}
      />
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight brand-gradient-text">
          FÈRÈ_SÔ
        </span>
      )}
    </span>
  );
}
