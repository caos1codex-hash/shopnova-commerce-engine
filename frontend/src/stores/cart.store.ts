import { create } from "zustand";

interface CartItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  productImage?: string;
}

interface CartState {
  items: CartItem[];
  total: number;
  count: number;
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  total: 0,
  count: 0,
  addItem: (item) =>
    set((state) => {
      const existing = state.items.find(
        (i) => i.productId === item.productId
      );
      if (existing) {
        const items = state.items.map((i) =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
        return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
      }
      const items = [...state.items, { ...item, id: crypto.randomUUID() }];
      return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  removeItem: (id) =>
    set((state) => {
      const items = state.items.filter((i) => i.id !== id);
      return { items, count: items.length, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  updateQuantity: (id, quantity) =>
    set((state) => {
      const items = state.items.map((i) => (i.id === id ? { ...i, quantity } : i));
      return { items, total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) };
    }),
  clearCart: () => set({ items: [], total: 0, count: 0 }),
}));
