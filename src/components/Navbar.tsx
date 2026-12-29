import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { ShoppingBag, Menu, X, Search, Heart, UserRound, Camera, Home as HomeIcon, Gem } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { products } from '@/data/products';

type SearchProduct = { id: string; name: string; category: string; image: string; price: number };

function imageHistogram(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement('canvas'); canvas.width = 24; canvas.height = 24;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(source, 0, 0, 24, 24);
  const pixels = context.getImageData(0, 0, 24, 24).data;
  const bins = new Array(48).fill(0);
  for (let i = 0; i < pixels.length; i += 16) {
    if (pixels[i + 3] < 32) continue;
    const r = pixels[i] / 255, g = pixels[i + 1] / 255, b = pixels[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    let hue = 0;
    if (delta) hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    hue = ((hue * 60 + 360) % 360) / 360;
    bins[Math.min(11, Math.floor(hue * 12))]++;
    bins[12 + Math.min(5, Math.floor((max ? delta / max : 0) * 6))]++;
    bins[18 + Math.min(5, Math.floor(max * 6))]++;
  }
  const total = bins.reduce((sum, value) => sum + value, 0) || 1;
  return bins.map(value => value / total);
}

function histogramDistance(a: number[], b: number[]) {
  return a.reduce((sum, value, index) => sum + Math.abs(value - b[index]), 0);
}

export function Navbar() {
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [photoResults, setPhotoResults] = useState<SearchProduct[] | null>(null);
  const [photoSearching, setPhotoSearching] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);
  const [sellerProducts, setSellerProducts] = useState<SearchProduct[]>([]);
  const [location] = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isDarkHero = ['/', '/about', '/high-jewelry', '/bespoke'].includes(location);
  const isLightText = !scrolled && !mobileMenuOpen && isDarkHero;
  useEffect(() => {
    let cancelled = false;
    fetch('/api/catalog/seller-products').then(response => response.ok ? response.json() : []).then((items: SearchProduct[]) => { if (!cancelled && Array.isArray(items)) setSellerProducts(items); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const allSearchProducts = useMemo(() => [...products, ...sellerProducts], [sellerProducts]);
  const textResults = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase();
    return query ? allSearchProducts.filter(item => `${item.name} ${item.category}`.toLocaleLowerCase().includes(query)).slice(0, 8) : [];
  }, [allSearchProducts, searchText]);

  const searchByPhoto = async (file?: File) => {
    if (!file) return;
    setPhotoMessage(''); setPhotoResults(null);
    if (!file.type.startsWith('image/')) { setPhotoMessage('Please choose an image file.'); return; }
    setPhotoSearching(true);
    try {
      const queryImage = await createImageBitmap(file);
      const target = imageHistogram(queryImage, queryImage.width, queryImage.height);
      queryImage.close();
      if (!target) throw new Error('Could not read this image.');
      const ranked = await Promise.all(allSearchProducts.map(async product => {
        try {
          const image = new Image(); image.crossOrigin = 'anonymous'; image.src = product.image;
          await image.decode();
          const histogram = imageHistogram(image, image.naturalWidth, image.naturalHeight);
          return { product, distance: histogram ? histogramDistance(target, histogram) : Infinity };
        } catch { return { product, distance: Infinity }; }
      }));
      const matches = ranked.filter(item => Number.isFinite(item.distance)).sort((a, b) => a.distance - b.distance).slice(0, 8).map(item => item.product);
      setPhotoResults(matches);
      if (!matches.length) setPhotoMessage('Could not compare product photos right now. Try searching by name.');
    } catch { setPhotoMessage('Could not read this image. Try a JPG, PNG or WebP photo.'); }
    finally { setPhotoSearching(false); }
  };

  return (
    <header 
      className={cn(
        "fixed top-0 w-full z-50 transition-all duration-300",
        scrolled ? "bg-background/95 backdrop-blur-md border-b border-border py-2.5 md:py-4" : location === "/" ? "bg-[#101923] py-2.5 md:py-4" : "bg-background/95 backdrop-blur-md border-b border-border py-2.5 md:bg-transparent md:backdrop-blur-none md:border-0 md:py-6",
        isLightText ? "text-white" : "text-foreground"
      )}
    >
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between">
          
          {/* Mobile Menu Toggle */}
          <button 
            aria-label="Open navigation menu"
            className="xl:hidden grid h-11 w-11 -ml-2 place-items-center rounded-full hover:bg-black/5 transition-colors"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Desktop Links (Left) */}
          <nav className="hidden xl:flex items-center gap-6 text-xs uppercase tracking-widest flex-1">
            <Link href="/collections" className="hover:text-primary transition-colors duration-300">
              Collections
            </Link>
            <Link href="/high-jewelry" className="hover:text-primary transition-colors duration-300">
              High Jewelry
            </Link>
            <Link href="/gifting" className="hover:text-primary transition-colors duration-300">
              Gifts
            </Link>
            <Link href="/bespoke" className="hover:text-primary transition-colors duration-300">
              Bespoke
            </Link>
          </nav>

          {/* Logo */}
          <div className="flex-1 flex justify-center xl:flex-none">
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <Logo variant="horizontal" />
            </Link>
          </div>

          {/* Desktop Links & Icons (Right) */}
          <div className="flex-1 flex items-center justify-end gap-4 md:gap-6">
            <div className="hidden xl:flex items-center gap-6 text-xs uppercase tracking-widest mr-4">
              <Link href="/journal" className="hover:text-primary transition-colors duration-300">
                Journal
              </Link>
              <Link href="/about" className="hover:text-primary transition-colors duration-300">
                Maison
              </Link>
            </div>

            <button aria-label="Search products" onClick={() => setSearchOpen(true)} className="grid h-11 w-10 place-items-center hover:text-primary transition-colors">
              <Search className="w-5 h-5" />
            </button>
            <Link href="/wishlist" aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ''}`} className="hidden md:block hover:text-primary transition-colors relative">
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link href={user ? '/profile' : '/login'} className="hidden xl:block hover:text-primary transition-colors" aria-label={user ? 'View profile' : 'Sign in'}>
              <UserRound className="w-5 h-5" />
            </Link>
            <button 
              aria-label={`Shopping bag${cartCount ? `, ${cartCount} items` : ''}`}
              className="grid h-11 w-10 place-items-center hover:text-primary transition-colors relative"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <nav aria-label="Quick navigation" className="mobile-quick-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#ded7ca] bg-[#fbfaf7]/95 pb-[env(safe-area-inset-bottom)] text-[#655b4b] shadow-[0_-6px_24px_rgba(46,39,28,.08)] backdrop-blur-md xl:hidden">
        <Link href="/" aria-current={location === '/' ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[.12em] ${location === '/' ? 'text-[#8a6d38]' : ''}`}><HomeIcon className="h-[18px] w-[18px]" strokeWidth={1.6}/>Home</Link>
        <Link href="/collections" aria-current={location === '/collections' ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[.12em] ${location === '/collections' ? 'text-[#8a6d38]' : ''}`}><Gem className="h-[18px] w-[18px]" strokeWidth={1.6}/>Explore</Link>
        <Link href="/wishlist" aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ''}`} className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[.12em]"><Heart className="h-[18px] w-[18px]" strokeWidth={1.6}/>{wishlistCount > 0 && <span className="absolute left-[calc(50%+7px)] top-2 h-4 min-w-4 rounded-full bg-primary px-1 text-center text-[9px] leading-4 text-primary-foreground">{wishlistCount}</span>}Saved</Link>
        <Link href={user ? '/profile' : '/login'} aria-label={user ? 'Your profile' : 'Sign in'} aria-current={location === '/profile' ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[.12em] ${location === '/profile' ? 'text-[#8a6d38]' : ''}`}><UserRound className="h-[18px] w-[18px]" strokeWidth={1.6}/>{user ? 'Profile' : 'Sign in'}</Link>
        <button type="button" onClick={() => setIsCartOpen(true)} aria-label={`Open shopping bag${cartCount ? `, ${cartCount} items` : ''}`} className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[.12em]"><ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6}/>{cartCount > 0 && <span className="absolute left-[calc(50%+7px)] top-2 h-4 min-w-4 rounded-full bg-primary px-1 text-center text-[9px] leading-4 text-primary-foreground">{cartCount}</span>}Bag</button>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[55] bg-background text-foreground flex flex-col overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-between items-center p-4 border-b border-border">
            <div className="pl-2">
              <Logo variant="horizontal" />
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="p-2 hover:opacity-70 transition-opacity">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 p-5 font-serif mt-2">
            {[
              ['/', 'Home'], ['/collections', 'Collections'], ['/high-jewelry', 'High Jewelry'], ['/gifting', 'Gifting'], ['/bespoke', 'Bespoke Commission'], ['/journal', 'The Journal'], ['/diamond-guide', 'Diamond Guide'], ['/about', 'The Maison'], ['/contact', 'Contact Boutiques'], [user ? '/profile' : '/login', user ? 'My Account' : 'Sign In'],
            ].map(([href, label]) => <Link key={href} href={href} onClick={() => setMobileMenuOpen(false)} className="flex min-h-14 items-center border-b border-border px-2 text-lg">{label}</Link>)}
          </div>
          <button type="button" onClick={() => { setMobileMenuOpen(false); setSearchOpen(true); }} className="mx-5 mt-2 flex min-h-12 items-center gap-3 border border-border px-4 text-sm text-muted-foreground"><Search className="h-4 w-4"/>Search the collection</button>
        </div>
      )}
      {searchOpen && <div className="fixed inset-0 z-[60] bg-black/40" onMouseDown={event => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-label="Search products" className="mx-auto mt-[max(1rem,env(safe-area-inset-top))] w-[min(100vw,720px)] max-h-[calc(100dvh-2rem)] overflow-y-auto bg-background p-4 shadow-xl text-foreground sm:mt-20 sm:w-[min(92vw,720px)] sm:p-5 md:p-7">
          <div className="flex items-center gap-3 border-b border-border pb-4"><Search className="w-5 h-5 text-primary shrink-0"/><input autoFocus value={searchText} onChange={event => { setSearchText(event.target.value); setPhotoResults(null); }} onKeyDown={event => { if (event.key === 'Escape') setSearchOpen(false); }} placeholder="Search jewelry by name or category" className="flex-1 bg-transparent outline-none text-sm"/><button aria-label="Close search" onClick={() => setSearchOpen(false)}><X className="w-5 h-5"/></button></div>
          <div className="flex items-center justify-between gap-3 py-4"><p className="text-xs text-muted-foreground">Find a piece you love</p><button onClick={() => photoInput.current?.click()} className="inline-flex items-center gap-2 border border-border px-3 py-2 text-xs hover:border-primary"><Camera className="w-4 h-4"/> Search by photo</button><input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={event => { void searchByPhoto(event.target.files?.[0]); event.currentTarget.value = ''; }}/></div>
          {photoSearching && <p className="py-6 text-sm text-muted-foreground">Finding visually similar pieces…</p>}
          {photoMessage && <p role="status" className="py-4 text-sm text-muted-foreground">{photoMessage}</p>}
          {(photoResults || textResults).length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(photoResults || textResults).map(item => <Link key={item.id} href={`/product/${item.id}`} onClick={() => setSearchOpen(false)} className="group" ><img src={item.image} alt={item.name} className="aspect-square w-full bg-muted object-cover"/><p className="mt-2 text-xs group-hover:text-primary">{item.name}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.category}</p></Link>)}</div>}
          {!searchText && !photoResults && !photoSearching && <p className="pb-2 text-xs text-muted-foreground">Type to search, or add a photo to find similar jewelry.</p>}
          {searchText && !textResults.length && !photoResults && <p className="py-5 text-sm text-muted-foreground">No products match “{searchText}”.</p>}
        </section>
      </div>}
    </header>
  );
}
