import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: { id: string; name: string; price: number; image: string }, quantity?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const storageKey = user?.id || 'guest';

  // Load guest data locally; signed-in customers merge it with their saved database cart.
  useEffect(() => {
    let active = true;
    setHydratedFor(null);
    let localItems: CartItem[] = [];
    try {
      const saved = localStorage.getItem('shine_cart');
      if (saved) localItems = JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load cart', e);
    }
    if (!user) {
      localStorage.setItem('shine_cart_owner', 'guest');
      setItems(localItems);
      setHydratedFor('guest');
    } else {
      const token = localStorage.getItem('shine_customer_token');
      void fetch('/api/customer/account-data', { headers: { Authorization: `Bearer ${token || ''}` } })
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not load saved cart.');
          const owner = localStorage.getItem('shine_cart_owner');
          const databaseItems: CartItem[] = Array.isArray(result.cartItems) ? result.cartItems : [];
          const mergeGuestItems = owner !== user.id;
          const merged = new Map<string, CartItem>();
          for (const item of [...databaseItems, ...(mergeGuestItems ? localItems : [])]) {
            const previous = merged.get(item.id);
            merged.set(item.id, { ...item, quantity: item.quantity + (previous?.quantity || 0) });
          }
          if (active) { setItems([...merged.values()]); localStorage.setItem('shine_cart_owner', user.id); }
        })
        .catch((error) => { console.error('Failed to sync cart', error); if (active) setItems(localItems); })
        .finally(() => { if (active) setHydratedFor(storageKey); });
    }
    return () => { active = false; };
  }, [user?.id]);

  // Save to local storage
  useEffect(() => {
    if (hydratedFor === storageKey) {
      localStorage.setItem('shine_cart', JSON.stringify(items));
      if (user) {
        const token = localStorage.getItem('shine_customer_token');
        void fetch('/api/customer/cart', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }, body: JSON.stringify({ items }) })
          .then((response) => { if (!response.ok) console.error('Could not save cart to the database.'); })
          .catch((error) => console.error('Could not save cart to the database.', error));
      }
    }
  }, [items, hydratedFor, storageKey, user?.id]);

  const addToCart = (product: { id: string; name: string; price: number; image: string }, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => 
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { ...product, quantity }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id);
      return;
    }
    setItems((prev) => 
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const cartCount = items.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = items.reduce((total, item) => total + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount,
      cartTotal,
      isCartOpen,
      setIsCartOpen
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
