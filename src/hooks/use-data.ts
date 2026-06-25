import { useEffect } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  productsApi,
  servicesApi,
  customersApi,
  ordersApi,
  inventoryApi,
  salesApi,
  videosApi,
  campaignsApi,
  notificationsApi,
  type ProductRow,
  type ServiceRow,
  type CustomerRow,
} from "@/lib/db";

// ---------- Realtime: refresh queries when DB changes ----------
export function useRealtimeSync() {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel("ferreso-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        qc.invalidateQueries({ queryKey: ["products"] });
        qc.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        qc.invalidateQueries({ queryKey: ["orders"] });
        qc.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "inventory_transactions" }, () => {
        qc.invalidateQueries({ queryKey: ["inventory"] });
        qc.invalidateQueries({ queryKey: ["products"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "generated_videos" }, () => {
        qc.invalidateQueries({ queryKey: ["videos"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "marketing_campaigns" }, () => {
        qc.invalidateQueries({ queryKey: ["campaigns"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => {
        qc.invalidateQueries({ queryKey: ["notifications"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}

// ---------- PRODUCTS ----------
export const useProducts = () =>
  useQuery({ queryKey: ["products"], queryFn: productsApi.list });

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ProductRow>) => productsApi.create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produit ajouté");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ProductRow> }) =>
      productsApi.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produit mis à jour");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produit supprimé");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- SERVICES ----------
export const useServices = () =>
  useQuery({ queryKey: ["services"], queryFn: servicesApi.list });

export function useCreateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ServiceRow>) => servicesApi.create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      toast.success("Service ajouté");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

export function useUpdateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ServiceRow> }) =>
      servicesApi.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      toast.success("Service mis à jour");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

export function useDeleteService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => servicesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      toast.success("Service supprimé");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- CUSTOMERS ----------
export const useCustomers = () =>
  useQuery({ queryKey: ["customers"], queryFn: customersApi.list });

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<CustomerRow>) => customersApi.create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Client ajouté");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => customersApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Client supprimé");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- INVENTORY ----------
export const useInventoryTx = (productId?: string) =>
  useQuery({
    queryKey: ["inventory", productId ?? "all"],
    queryFn: () => inventoryApi.transactions(productId),
  });

export function useStockMove() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inventoryApi.move,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Mouvement de stock enregistré");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- ORDERS ----------
export const useOrders = () =>
  useQuery({ queryKey: ["orders"], queryFn: ordersApi.list });

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Commande créée");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- SALES / DASHBOARD ----------
export const useRecentSales = (days = 30) =>
  useQuery({ queryKey: ["dashboard", "sales", days], queryFn: () => salesApi.recent(days) });

/** Longer window used for analytics & business intelligence. */
export const useSalesHistory = (days = 180) =>
  useQuery({ queryKey: ["dashboard", "sales", days], queryFn: () => salesApi.recent(days) });

/** Unified sales ledger (mobile + web) for the sales center. */
export const useSalesLedger = (days = 90) =>
  useQuery({ queryKey: ["sales", "ledger", days], queryFn: () => salesApi.ledger(days) });

export function useRegisterSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: salesApi.register,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["sales"] });
    },
    onError: (e: Error) => toast.error("Échec de la vente", { description: e.message }),
  });
}

// ---------- VIDEOS ----------
export const useVideos = (productId?: string) =>
  useQuery({
    queryKey: ["videos", productId ?? "all"],
    queryFn: () => videosApi.list(productId),
  });

// ---------- MARKETING CAMPAIGNS ----------
export const useCampaigns = () =>
  useQuery({ queryKey: ["campaigns"], queryFn: campaignsApi.list });

export function useDeleteCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => campaignsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Campagne supprimée");
    },
    onError: (e: Error) => toast.error("Échec", { description: e.message }),
  });
}

// ---------- NOTIFICATIONS ----------
export const useNotifications = () =>
  useQuery({ queryKey: ["notifications"], queryFn: notificationsApi.list });
