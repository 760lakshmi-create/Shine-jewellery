import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';

interface WishlistContextType {
  wishlistItems: string[]; // Array of product IDs
  toggleWishlist: (id: string) => void;
  isInWishlist: (id: string) => boolean;
  wishlistCount: number;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [wishlistItems, setWishlistItems] = useState<string[]>([]);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const storageKey = user?.id || 'guest';

  useEffect(() => {
    let active = true;
    setHydratedFor(null);
    let localItems: string[] = [];
    try {
      const saved = localStorage.getItem('shine_wishlist');
      if (saved) localItems = JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load wishlist', e);
    }
    if (!user) {
      localStorage.setItem('shine_wishlist_owner', 'guest');
      setWishlistItems(localItems);
      setHydratedFor('guest');
    } else {
      const token = localStorage.getItem('shine_customer_token');
      void fetch('/api/customer/account-data', { headers: { Authorization: `Bearer ${token || ''}` } })
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not load saved wishlist.');
          const savedItems = Array.isArray(result.wishlistItems) ? result.wishlistItems : [];
          const owner = localStorage.getItem('shine_wishlist_owner');
          if (active) {
            setWishlistItems([...new Set([...savedItems, ...(owner !== user.id ? localItems : [])])]);
            localStorage.setItem('shine_wishlist_owner', user.id);
          }
        })
        .catch((error) => { console.error('Failed to sync wishlist', error); if (active) setWishlistItems(localItems); })
        .finally(() => { if (active) setHydratedFor(storageKey); });
    }
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (hydratedFor === storageKey) {
      localStorage.setItem('shine_wishlist', JSON.stringify(wishlistItems));
      if (user) {
        const token = localStorage.getItem('shine_customer_token');
        void fetch('/api/customer/wishlist', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }, body: JSON.stringify({ items: wishlistItems }) })
          .then((response) => { if (!response.ok) console.error('Could not save wishlist to the database.'); })
          .catch((error) => console.error('Could not save wishlist to the database.', error));
      }
    }
  }, [wishlistItems, hydratedFor, storageKey, user?.id]);

  const toggleWishlist = (id: string) => {
    setWishlistItems((prev) => 
      prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
    );
  };

  const isInWishlist = (id: string) => wishlistItems.includes(id);
  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider value={{
      wishlistItems,
      toggleWishlist,
      isInWishlist,
      wishlistCount
    }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
