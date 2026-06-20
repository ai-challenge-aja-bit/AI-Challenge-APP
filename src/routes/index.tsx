import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TrendingUp, Mic } from "lucide-react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FÈRÈ_SÔ — Le Marché Intelligent | Copilote IA pour PME" },
      {
        name: "description",
        content:
          "FÈRÈ_SÔ est le copilote IA des PME africaines : gérez stock, produits, ventes, clients et marketing. Votre commerce devient intelligent.",
      },
      { property: "og:title", content: "FÈRÈ_SÔ — Le Marché Intelligent" },
      { property: "og:description", content: "Le copilote IA des PME africaines." },
    ],
  }),
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDone(true), 3200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (done) navigate({ to: "/app/dashboard" });
  }, [done, navigate]);

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-gradient-hero px-6 text-center">
      {/* ambient blobs */}
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-gold/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-16 h-72 w-72 rounded-full bg-primary-glow/40 blur-3xl" />

      <div className="relative flex flex-col items-center">
        {/* rotating ring */}
        <div className="relative grid place-items-center">
          <div className="animate-spin-ring absolute h-44 w-44 rounded-full border-2 border-dashed border-white/40" />
          <div className="animate-logo-pop grid h-28 w-28 place-items-center rounded-3xl bg-white shadow-glow">
            <Logo size={84} />
          </div>
          {/* rising arrow accent */}
          <div className="animate-arrow-rise absolute -right-6 -top-6 grid h-11 w-11 place-items-center rounded-2xl bg-gold text-gold-foreground shadow-gold">
            <TrendingUp className="h-6 w-6" strokeWidth={2.6} />
          </div>
        </div>

        <h1 className="animate-fade-up mt-10 font-display text-4xl font-extrabold text-white [animation-delay:0.5s]">
          FÈRÈ_SÔ
        </h1>
        <p className="animate-fade-up mt-1 text-sm font-semibold uppercase tracking-[0.3em] text-white/80 [animation-delay:0.7s]">
          Le Marché Intelligent
        </p>

        <p className="animate-fade-up mt-8 max-w-xs text-lg font-medium text-white [animation-delay:1.1s]">
          « Votre commerce devient intelligent »
        </p>

        {/* AI mic pulse */}
        <div className="animate-fade-up mt-10 [animation-delay:1.4s]">
          <div className="animate-mic-pulse grid h-14 w-14 place-items-center rounded-full bg-white/95 text-primary">
            <Mic className="h-6 w-6" />
          </div>
        </div>
      </div>

      <button
        onClick={() => setDone(true)}
        className="absolute bottom-8 text-xs font-semibold uppercase tracking-widest text-white/70 transition hover:text-white"
      >
        Passer →
      </button>
    </div>
  );
}
