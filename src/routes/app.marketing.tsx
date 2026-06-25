import { createFileRoute } from "@tanstack/react-router";
import { MarketingCenter } from "@/components/MarketingCenter";

export const Route = createFileRoute("/app/marketing")({
  head: () => ({ meta: [{ title: "Marketing IA — FÈRÈ_SÔ" }] }),
  component: MarketingPage,
});

function MarketingPage() {
  return <MarketingCenter />;
}
