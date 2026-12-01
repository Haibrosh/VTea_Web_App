export type DrinkLevel = 0 | 30 | 50 | 70 | 100;

export const DRINK_LEVEL_OPTIONS: DrinkLevel[] = [0, 30, 50, 70, 100];
export const DEFAULT_SUGAR_LEVEL: DrinkLevel = 100;
export const DEFAULT_ICE_LEVEL: DrinkLevel = 100;

export function formatSugarIce(sugarLevel?: number, iceLevel?: number): string {
  return `Đường ${sugarLevel ?? DEFAULT_SUGAR_LEVEL}% • Đá ${iceLevel ?? DEFAULT_ICE_LEVEL}%`;
}

export interface Topping {
  id: string;
  name: string;
  price: number;
  imageUrl?: string;
  category?: string;
}

export interface SelectedTopping {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Product {
  id: string | number;
  name: string;
  price: number;
  category: string;
  imageUrl?: string;
  description?: string;
}

export interface CartItem {
  id: string; // unique cart item id
  product: Product;
  quantity: number;
  toppings: SelectedTopping[];
  sugarLevel?: DrinkLevel;
  iceLevel?: DrinkLevel;
}
