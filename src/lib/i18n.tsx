import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const LANGUAGES = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "bm", label: "Bambara", flag: "🇲🇱" },
  { code: "ff", label: "Pulaar / Fulani", flag: "🌍" },
  { code: "wo", label: "Wolof", flag: "🇸🇳" },
  { code: "mnk", label: "Malinké", flag: "🌍" },
  { code: "sus", label: "Soussou", flag: "🇬🇳" },
  { code: "ha", label: "Hausa", flag: "🇳🇬" },
  { code: "sw", label: "Swahili", flag: "🇰🇪" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

type Dict = Record<string, string>;

const strings: Record<string, Dict> = {
  fr: {
    dashboard: "Tableau de bord",
    products: "Produits",
    inventory: "Stock",
    marketplace: "Marché",
    customers: "Clients",
    marketing: "Marketing",
    sales: "Ventes",
    insights: "Analyses IA",
    "ai.copilot": "Copilote IA",
    "ai.placeholder": "Dites ou écrivez une commande…",
    "ai.greeting": "Bonjour ! Je suis votre copilote FÈRÈ_SÔ. Dites-moi ce que vous avez vendu ou demandez-moi vos chiffres.",
    "stat.products": "Produits",
    "stat.customers": "Clients",
    "stat.sales": "Ventes",
    "stat.revenue": "Chiffre d'affaires",
    slogan: "Votre commerce devient intelligent",
  },
  en: {
    dashboard: "Dashboard",
    products: "Products",
    inventory: "Inventory",
    marketplace: "Marketplace",
    customers: "Customers",
    marketing: "Marketing",
    sales: "Sales",
    insights: "AI Insights",
    "ai.copilot": "AI Copilot",
    "ai.placeholder": "Say or type a command…",
    "ai.greeting": "Hello! I'm your FÈRÈ_SÔ copilot. Tell me what you sold or ask me for your numbers.",
    "stat.products": "Products",
    "stat.customers": "Customers",
    "stat.sales": "Sales",
    "stat.revenue": "Revenue",
    slogan: "Your business gets smarter",
  },
};

interface I18nCtx {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (key: string) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("fr");

  useEffect(() => {
    const saved = localStorage.getItem("fere_lang") as LangCode | null;
    if (saved) setLangState(saved);
  }, []);

  const setLang = (l: LangCode) => {
    setLangState(l);
    localStorage.setItem("fere_lang", l);
  };

  const t = (key: string) => strings[lang]?.[key] ?? strings.fr[key] ?? key;

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
