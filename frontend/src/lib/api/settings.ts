import api from "../api";

export type PublicStoreSettings = {
  store_name: string;
  phone: string;
  email: string;
  address: string;
  instagram: string;
  telegram: string;
  whatsapp: string;
  shipping_cost: number;
  free_shipping_threshold: number;
  announcement: string;
};

export async function fetchStoreSettings(): Promise<PublicStoreSettings> {
  const { data } = await api.get<{ success: boolean; settings: PublicStoreSettings }>(
    "/store/settings/"
  );
  return data.settings;
}
