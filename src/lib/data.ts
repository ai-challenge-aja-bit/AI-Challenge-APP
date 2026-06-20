// FÈRÈ_SÔ — mock domain data for the MVP front-end.
// Replace with Lovable Cloud queries when the backend is wired up.

export type Currency = "FCFA";

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  sellingPrice: number;
  costPrice: number;
  quantity: number;
  lowStockThreshold: number;
  sku: string;
  barcode: string;
  image: string;
  bestSeller?: boolean;
  newArrival?: boolean;
  promo?: number; // percent off
  hasVideo?: boolean;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  segment: "VIP" | "Loyal" | "Inactive" | "New";
  totalSpent: number;
  orders: number;
  lastOrder: string;
  avatar: string;
}

export interface SalePoint {
  label: string;
  sales: number;
  revenue: number;
}

export const fmt = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

const img = (seed: string, q = "") =>
  `https://images.unsplash.com/${seed}?auto=format&fit=crop&w=600&q=70${q}`;

export const products: Product[] = [
  {
    id: "p1",
    name: "Riz parfumé 25kg",
    category: "Céréales",
    description: "Riz long grain parfumé, sac de 25kg. Qualité premium importée.",
    sellingPrice: 18500,
    costPrice: 14000,
    quantity: 4,
    lowStockThreshold: 10,
    sku: "RIZ-25",
    barcode: "6001240010012",
    image: img("photo-1586201375761-83865001e31c"),
    bestSeller: true,
    hasVideo: true,
  },
  {
    id: "p2",
    name: "Huile végétale 5L",
    category: "Épicerie",
    description: "Huile végétale raffinée, bidon de 5 litres.",
    sellingPrice: 7000,
    costPrice: 5200,
    quantity: 32,
    lowStockThreshold: 12,
    sku: "HUI-5L",
    barcode: "6001240020021",
    image: img("photo-1474979266404-7eaacbcd87c5"),
    bestSeller: true,
    promo: 10,
    hasVideo: true,
  },
  {
    id: "p3",
    name: "Sucre en poudre 50kg",
    category: "Épicerie",
    description: "Sucre blanc cristallisé, sac de 50kg.",
    sellingPrice: 32000,
    costPrice: 27000,
    quantity: 18,
    lowStockThreshold: 8,
    sku: "SUC-50",
    barcode: "6001240030030",
    image: img("photo-1581441363689-1f3c3c414635"),
    newArrival: true,
  },
  {
    id: "p4",
    name: "Lait en poudre 900g",
    category: "Produits laitiers",
    description: "Lait entier en poudre instantané, boîte de 900g.",
    sellingPrice: 6500,
    costPrice: 4800,
    quantity: 56,
    lowStockThreshold: 20,
    sku: "LAI-900",
    barcode: "6001240040049",
    image: img("photo-1550583724-b2692b85b150"),
    newArrival: true,
  },
  {
    id: "p5",
    name: "Savon de Marseille (carton)",
    category: "Hygiène",
    description: "Carton de 48 savons de Marseille 200g.",
    sellingPrice: 14000,
    costPrice: 9500,
    quantity: 2,
    lowStockThreshold: 6,
    sku: "SAV-48",
    barcode: "6001240050058",
    image: img("photo-1600857544200-b2f666a9a2ec"),
  },
  {
    id: "p6",
    name: "Jus de fruits 1L (pack 6)",
    category: "Boissons",
    description: "Pack de 6 jus de fruits tropicaux 1L.",
    sellingPrice: 5400,
    costPrice: 3800,
    quantity: 70,
    lowStockThreshold: 24,
    sku: "JUS-6",
    barcode: "6001240060067",
    image: img("photo-1600271886742-f049cd451bba"),
    promo: 15,
    bestSeller: true,
    hasVideo: true,
  },
  {
    id: "p7",
    name: "Pâtes alimentaires 500g",
    category: "Épicerie",
    description: "Spaghetti de blé dur, paquet de 500g.",
    sellingPrice: 850,
    costPrice: 520,
    quantity: 240,
    lowStockThreshold: 50,
    sku: "PAT-500",
    barcode: "6001240070076",
    image: img("photo-1551462147-37885acc36f1"),
  },
  {
    id: "p8",
    name: "Thé vert (boîte 100 sachets)",
    category: "Boissons",
    description: "Thé vert de Chine, boîte de 100 sachets.",
    sellingPrice: 3200,
    costPrice: 1900,
    quantity: 14,
    lowStockThreshold: 10,
    sku: "THE-100",
    barcode: "6001240080085",
    image: img("photo-1627435601361-ec25f5b1d0e5"),
    newArrival: true,
  },
];

export const services: Service[] = [
  { id: "s1", name: "Livraison express", description: "Livraison en ville sous 2h.", price: 2000, duration: "2 h" },
  { id: "s2", name: "Conseil nutrition", description: "Accompagnement alimentation familiale.", price: 5000, duration: "45 min" },
  { id: "s3", name: "Installation boutique", description: "Aménagement et mise en rayon.", price: 25000, duration: "1 jour" },
];

export const customers: Customer[] = [
  { id: "c1", name: "Aïssata Diallo", phone: "+223 76 12 34 56", segment: "VIP", totalSpent: 1240000, orders: 48, lastOrder: "Il y a 2 jours", avatar: img("photo-1531123897727-8f129e1688ce") },
  { id: "c2", name: "Moussa Traoré", phone: "+223 65 98 76 54", segment: "Loyal", totalSpent: 620000, orders: 27, lastOrder: "Il y a 5 jours", avatar: img("photo-1507003211169-0a1dd7228f2d") },
  { id: "c3", name: "Fatoumata Keïta", phone: "+223 70 11 22 33", segment: "VIP", totalSpent: 980000, orders: 39, lastOrder: "Hier", avatar: img("photo-1438761681033-6461ffad8d80") },
  { id: "c4", name: "Ibrahim Coulibaly", phone: "+223 79 44 55 66", segment: "Inactive", totalSpent: 145000, orders: 6, lastOrder: "Il y a 2 mois", avatar: img("photo-1500648767791-00dcc994a43e") },
  { id: "c5", name: "Mariam Sanogo", phone: "+223 66 77 88 99", segment: "New", totalSpent: 38000, orders: 2, lastOrder: "Il y a 1 semaine", avatar: img("photo-1544005313-94ddf0286df2") },
];

export const dailySales: SalePoint[] = [
  { label: "Lun", sales: 24, revenue: 320000 },
  { label: "Mar", sales: 31, revenue: 410000 },
  { label: "Mer", sales: 18, revenue: 250000 },
  { label: "Jeu", sales: 39, revenue: 520000 },
  { label: "Ven", sales: 52, revenue: 720000 },
  { label: "Sam", sales: 61, revenue: 880000 },
  { label: "Dim", sales: 28, revenue: 360000 },
];

export const weeklySales: SalePoint[] = [
  { label: "S1", sales: 180, revenue: 2400000 },
  { label: "S2", sales: 220, revenue: 2950000 },
  { label: "S3", sales: 198, revenue: 2610000 },
  { label: "S4", sales: 265, revenue: 3520000 },
];

export const monthlySales: SalePoint[] = [
  { label: "Jan", sales: 720, revenue: 9400000 },
  { label: "Fév", sales: 810, revenue: 10600000 },
  { label: "Mar", sales: 760, revenue: 9900000 },
  { label: "Avr", sales: 920, revenue: 12100000 },
  { label: "Mai", sales: 1040, revenue: 13800000 },
  { label: "Jun", sales: 980, revenue: 12900000 },
];

// Forecast (prediction module)
export const salesForecast = [
  { label: "Jul", actual: 980, forecast: 980 },
  { label: "Aoû", actual: null as number | null, forecast: 1120 },
  { label: "Sep", actual: null as number | null, forecast: 1180 },
  { label: "Oct", actual: null as number | null, forecast: 1350 },
];

export interface AIRecommendation {
  id: string;
  type: "stock" | "marketing" | "strategy" | "demand";
  title: string;
  body: string;
}

export const aiRecommendations: AIRecommendation[] = [
  { id: "r1", type: "stock", title: "Réapprovisionner le riz", body: "Le riz parfumé 25kg est sous le seuil (4 restants). Demande forte le week-end — commandez 30 sacs." },
  { id: "r2", type: "demand", title: "Préparez la saison", body: "La demande en boissons augmente de +18% chaque mois. Augmentez votre stock de jus et thé." },
  { id: "r3", type: "strategy", title: "Stock dormant détecté", body: "Le savon de Marseille tourne lentement. Lancez une promotion -10% pour libérer la trésorerie." },
  { id: "r4", type: "marketing", title: "Client VIP inactif", body: "Ibrahim Coulibaly n'a pas commandé depuis 2 mois. Envoyez une offre WhatsApp personnalisée." },
];

export const stockStatus = (p: Product) => {
  if (p.quantity <= p.lowStockThreshold) return "low" as const;
  if (p.quantity > p.lowStockThreshold * 8) return "over" as const;
  return "ok" as const;
};

export const totals = {
  products: products.length,
  customers: customers.length,
  sales: 1248,
  revenue: 41800000,
};
