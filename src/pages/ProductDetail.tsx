import React, { useEffect } from 'react';
import { useRoute, Link } from 'wouter';
import { products, formatPrice } from '@/data/products';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { ArrowLeft, Check, Heart, Shield, ShieldCheck, Truck, X, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { updatePageMetadata } from '@/lib/seo';

type StorefrontProduct = { id: string; name: string; price: number; image: string; category: string; description: string; details?: string[]; largeImage?: string; galleryImages?: string[]; metalType?: string; purity?: string; goldWeightGrams?: number; makingCharges?: number; hallmarkingNumber?: string };
const API = '/api';
const RECENTLY_VIEWED_KEY = 'shine_recently_viewed_products';
const MAX_RECENTLY_VIEWED = 6;

export default function ProductDetail() {
  const [, params] = useRoute('/product/:id');
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [isAdded, setIsAdded] = React.useState(false);
  const [recentlyViewed, setRecentlyViewed] = React.useState<StorefrontProduct[]>([]);
  const [sellerProduct, setSellerProduct] = React.useState<StorefrontProduct | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0);
  const [zoomOpen, setZoomOpen] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const [isLoadingSellerProduct, setIsLoadingSellerProduct] = React.useState(false);
  const staticProduct = products.find(p => p.id === params?.id);
  const product: StorefrontProduct | undefined = staticProduct || sellerProduct || undefined;

  useEffect(() => {
    if (!product) return;
    updatePageMetadata(`${product.name} | ${product.category.replaceAll('-', ' ')} Jewellery | SHINE`, product.description);
  }, [product]);

  useEffect(() => {
    if (!params?.id || staticProduct) {
      setSellerProduct(null);
      setIsLoadingSellerProduct(false);
      return;
    }
    const controller = new AbortController();
    setIsLoadingSellerProduct(true);
    fetch(`${API}/catalog/seller-products/${encodeURIComponent(params.id)}`, { signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => { if (!controller.signal.aborted) setSellerProduct(result); })
      .catch(() => { if (!controller.signal.aborted) setSellerProduct(null); })
      .finally(() => { if (!controller.signal.aborted) setIsLoadingSellerProduct(false); });
    return () => controller.abort();
  }, [params?.id, staticProduct]);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedImageIndex(0);
    setZoomOpen(false);
    setZoomed(false);
  }, [params?.id]);

  useEffect(() => {
    if (!product) return;

    let history: StorefrontProduct[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
      if (Array.isArray(stored)) history = stored.filter((item): item is StorefrontProduct =>
        item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.image === 'string' && typeof item.price === 'number',
      );
    } catch {
      history = [];
    }

    const previousProducts = history.filter((item) => item.id !== product.id).slice(0, MAX_RECENTLY_VIEWED);
    setRecentlyViewed(previousProducts);
    try {
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify([product, ...previousProducts].slice(0, MAX_RECENTLY_VIEWED + 1)));
    } catch {
      // Keep the product page usable if browser storage is unavailable or full.
    }
  }, [product]);

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="font-serif text-4xl mb-4">{isLoadingSellerProduct ? 'Loading piece…' : 'Piece Not Found'}</h1>
        <Link href="/collections" className="border-b border-foreground uppercase tracking-widest text-xs">
          Return to Collections
        </Link>
      </div>
    );
  }

  const handleAdd = () => {
    addToCart(product);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const galleryImages = [...new Set([product.largeImage || product.image, ...(product.galleryImages || [])].filter(Boolean))];
  const selectedImage = galleryImages[selectedImageIndex] || product.image;
  const detailMetal = product.metalType || product.details?.find(detail => /gold|platinum|silver/i.test(detail)) || '';
  const detailPurity = product.purity || product.details?.find(detail => /\b\d{1,2}\s?k\b/i.test(detail))?.match(/\b\d{1,2}\s?k\b/i)?.[0] || '';

  return (
    <div className="min-h-screen bg-[#f6f3ec] pt-24">
      <div className="mx-auto max-w-[1380px] px-4 py-7 md:px-8 md:py-10">
        
        <Link href="/collections" className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#e3ddd2] bg-[#fbf9f4] px-3.5 py-2 text-[#756d60] shadow-sm transition hover:border-[#bdac88] hover:text-[#332e26] md:mb-9">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="text-[9px] font-medium uppercase tracking-[.16em]">Back to Collections</span>
        </Link>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(400px,.85fr)] lg:gap-10 xl:gap-14">
          
          {/* Images */}
          <div className="flex flex-col gap-3 lg:sticky lg:top-28">
            <div className="relative overflow-hidden rounded-[22px] border border-[#e4ddd2] bg-gradient-to-br from-[#eeeae1] via-[#f8f6f0] to-[#e9e3d8] p-2 shadow-[0_12px_36px_rgba(57,48,34,.07)] sm:p-3">
              <span className="absolute left-5 top-5 z-10 rounded-full border border-white/70 bg-white/75 px-3 py-1.5 text-[8px] font-medium uppercase tracking-[.18em] text-[#71664f] backdrop-blur">Shine · Fine jewellery</span>
              <button type="button" aria-label={`Zoom ${product.name}`} onClick={() => { setZoomed(false); setZoomOpen(true); }} className="group relative block aspect-[4/4.35] w-full cursor-zoom-in overflow-hidden rounded-[16px] bg-[#f1eee7]">
                <img src={selectedImage} alt={`${product.name}, ${product.category} jewellery view ${selectedImageIndex + 1}`} className="h-full w-full object-contain p-3 mix-blend-multiply transition-transform duration-700 group-hover:scale-[1.035] sm:p-5" />
                <span className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3.5 py-2.5 text-[9px] font-medium uppercase tracking-widest text-[#423b2e] shadow-sm backdrop-blur"><ZoomIn size={14}/> View detail</span>
              </button>
              {galleryImages.length > 1 && <div className="border-t border-border bg-background/80 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[9px] font-semibold uppercase tracking-[.18em] text-muted-foreground">360° detail viewer</span><span className="text-[9px] text-muted-foreground">Angle {selectedImageIndex + 1} of {galleryImages.length}</span></div><input aria-label="Rotate product view" type="range" min="0" max={galleryImages.length - 1} value={selectedImageIndex} onChange={event => setSelectedImageIndex(Number(event.target.value))} className="w-full accent-primary"/><div className="mt-2 flex gap-2 overflow-x-auto">{galleryImages.map((image,index)=><button key={`${index}-${image.slice(0,28)}`} type="button" onClick={() => setSelectedImageIndex(index)} aria-label={`Show angle ${index + 1}`} className={`h-14 w-12 shrink-0 overflow-hidden border ${selectedImageIndex === index ? 'border-primary ring-1 ring-primary' : 'border-border'}`}><img src={image} alt={`${product.name}, jewellery detail angle ${index + 1}`} className="h-full w-full object-cover"/></button>)}</div></div>}
            </div>
          </div>

          {/* Details */}
          <div className="rounded-[22px] border border-[#e6dfd4] bg-[#fbfaf6] p-5 shadow-[0_10px_30px_rgba(57,48,34,.045)] sm:p-7 lg:sticky lg:top-28 lg:p-8">
            <div className="mb-4 flex items-center justify-between gap-3"><p className="text-[9px] font-semibold uppercase tracking-[.22em] text-[#8a744e]">The Shine edit · {product.category}</p><span className="rounded-full border border-[#e8e2d7] bg-[#f5f1e8] px-2.5 py-1 text-[8px] font-medium uppercase tracking-[.14em] text-[#786747]">Selected piece</span></div>
            <h1 className="font-serif text-[38px] leading-[1.05] tracking-[-.035em] text-[#29251f] sm:text-5xl">{product.name}</h1>
            <p className="mt-4 text-[27px] font-serif tracking-tight text-[#423a2d]">{formatPrice(product.price)}</p>
            <p className="mt-1 text-[10px] text-[#8b8377]">Listed price · material details below</p>
            
            <div className="mb-6 mt-5 border-l-2 border-[#c1ae87] pl-4 text-[#71695e]">
              <p className="font-serif text-base leading-relaxed sm:text-lg">{product.description}</p>
            </div>

            <div className="mb-5 flex gap-3">
              <Button 
                onClick={handleAdd}
                disabled={isAdded}
                className="relative h-14 flex-1 overflow-hidden rounded-xl bg-[#302b25] font-sans text-xs uppercase tracking-[0.18em] text-[#fbf7ef] shadow-[0_6px_16px_rgba(48,43,37,.15)] transition-all hover:bg-[#51473a]"
              >
                <div className={`absolute inset-0 flex items-center justify-center transition-transform duration-500 ${isAdded ? 'translate-y-0' : '-translate-y-full'}`}>
                  <Check className="w-5 h-5 mr-2" /> Added to Bag
                </div>
                <div className={`absolute inset-0 flex items-center justify-center transition-transform duration-500 ${isAdded ? 'translate-y-full' : 'translate-y-0'}`}>
                  Place in Bag
                </div>
              </Button>

              <Button
                variant="outline"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isInWishlist(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}
                className="h-14 w-14 shrink-0 rounded-xl border-[#ddd5c7] bg-[#f6f3ec] transition-colors hover:bg-[#eee8dc]"
              >
                <Heart className={cn("w-6 h-6 transition-colors", isInWishlist(product.id) ? "fill-primary text-primary" : "text-foreground")} />
              </Button>
            </div>

            <div className="border-t border-[#e8e2d8] pt-5">
              <h3 className="font-serif text-lg">The details</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {product.details?.map((detail, i) => (
                  <li key={i} className="flex items-center gap-2.5 rounded-lg border border-[#ebe5da] bg-[#f7f4ee] px-3 py-2.5 text-[11px] text-[#6f685d]">
                    <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#a58b5c]" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>

            <section className="mt-5 rounded-xl border border-[#e5ded1] bg-[#f6f3ec] p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] uppercase tracking-[.2em] text-primary">Product transparency</p><h3 className="mt-1 font-serif text-xl">Price & purity</h3></div><ShieldCheck className="h-5 w-5 text-primary"/></div>
              <div className="mt-4 divide-y divide-border text-xs"><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Listed product price</span><strong>{formatPrice(product.price)}</strong></div><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Metal</span><strong className="text-right">{detailMetal || 'Not provided by seller'}</strong></div><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Purity</span><strong>{detailPurity || 'Not provided by seller'}</strong></div><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Gold weight</span><strong>{typeof product.goldWeightGrams === 'number' ? `${product.goldWeightGrams} g` : 'Not provided by seller'}</strong></div><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Making charges</span><strong>{typeof product.makingCharges === 'number' ? formatPrice(product.makingCharges) : 'Not provided by seller'}</strong></div><div className="flex justify-between gap-4 py-2.5"><span className="text-muted-foreground">Hallmark / certificate</span><strong className="text-right">{product.hallmarkingNumber || 'Not provided by seller'}</strong></div></div>
              <p className="mt-2 text-[9px] leading-relaxed text-muted-foreground">Weight, charges and hallmark details appear as supplied for this listing. The listed product price is the amount used at checkout.</p>
            </section>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#e9e3d9] bg-white/70 p-3">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#8a744e]" />
                <span><strong className="block text-[9px] uppercase tracking-wider">Secure checkout</strong><small className="mt-1 block text-[9px] leading-relaxed text-muted-foreground">Protected payment flow</small></span>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#e9e3d9] bg-white/70 p-3">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#8a744e]" />
                <span><strong className="block text-[9px] uppercase tracking-wider">7-day returns</strong><small className="mt-1 block text-[9px] leading-relaxed text-muted-foreground">Request within 7 days of delivery</small></span>
              </div>
            </div>

          </div>
        </div>

        {recentlyViewed.length > 0 && <section className="mt-12 border-t border-[#e6dfd4] pt-9">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <p className="uppercase tracking-[0.2em] text-xs text-muted-foreground mb-2">Your browsing history</p>
              <h2 className="font-serif text-3xl md:text-4xl">Recently Viewed</h2>
            </div>
            <span className="text-xs text-muted-foreground">Pieces you viewed earlier</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
            {recentlyViewed.map((item) => <Link key={item.id} href={`/product/${encodeURIComponent(item.id)}`} className="group block rounded-xl border border-[#e7e0d5] bg-[#fbfaf6] p-2.5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-3 aspect-[4/5] overflow-hidden rounded-lg bg-[#f0ede6]">
                <img src={item.largeImage || item.image} alt={`${item.name}, ${item.category} fine jewellery`} loading="lazy" className="h-full w-full object-contain p-2 mix-blend-multiply transition-transform duration-500 group-hover:scale-105" />
              </div>
              <p className="px-1 font-serif text-base leading-snug group-hover:text-primary transition-colors">{item.name}</p>
              <p className="mt-1 px-1 text-sm text-muted-foreground">{formatPrice(item.price)}</p>
            </Link>)}
          </div>
        </section>}
      </div>
      {zoomOpen && <div role="dialog" aria-modal="true" aria-label={`Zoomed view of ${product.name}`} onClick={() => setZoomOpen(false)} className="fixed inset-0 z-[80] grid place-items-center overflow-auto bg-[#171512]/95 p-3 sm:p-8"><div className="absolute right-4 top-4 z-10 flex gap-2"><button onClick={event => { event.stopPropagation(); setZoomed(value => !value); }} aria-label={zoomed ? 'Zoom out' : 'Zoom in'} className="rounded-full border border-white/30 bg-white/10 p-2 text-white"><ZoomIn size={20}/></button><button onClick={() => setZoomOpen(false)} aria-label="Close zoom" className="rounded-full border border-white/30 bg-white/10 p-2 text-white"><X size={20}/></button></div><img src={selectedImage} alt={`Detailed view of ${product.name}`} onClick={event => { event.stopPropagation(); setZoomed(value => !value); }} className={`max-h-[88vh] max-w-[94vw] cursor-zoom-in object-contain transition-transform duration-300 ${zoomed ? 'scale-[1.8] cursor-zoom-out' : ''}`}/><p className="fixed bottom-4 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-widest text-white/75">Tap image to zoom · click outside to close · {selectedImageIndex + 1} / {galleryImages.length}</p></div>}
    </div>
  );
}
