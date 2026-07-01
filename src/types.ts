export interface MenuItemType {
  id: number;
  name: string;
  desc: string;
  price: number;
  priceStr: string;
  image: string;
  tag?: string;
  bg?: string;
  category: string;
  discount?: number;
  isAvailable?: boolean; // true by default or undefined means available, false means out of stock
  toppings?: { name: string; price: number }[];
  variants?: { name: string; price?: number }[];
}

export interface CategoryType {
  id: string;
  name: string;
  icon: string;
}

export interface CartItem {
  item: MenuItemType;
  quantity: number;
  selectedVariant?: { name: string; price?: number };
  selectedToppings?: { name: string; price: number }[];
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  status: 0 | 1 | 2; 
  date: string;
  userId?: string;
}
