import { useEffect, useMemo, useState } from 'react';
import { products, formatPrice } from '@/data/products';
import { Link } from 'wouter';
import { ArrowUpRight, Heart, ShoppingBag, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/utils';

type StorefrontProduct = { id: string; name: string; category: string; price: number; image: string; largeImage?: string; description: string; details?: string[]; metalType?: string };
const API = '/api';
const categories = ['all', 'high-jewelry', 'necklaces', 'rings', 'bracelets', 'earrings'];

export default function Collections() {
  const [filter, setFilter] = useState<string>(() => {
    const category = new URLSearchParams(window.location.search).get('category')?.toLowerCase();
    return categories.includes(category || '') ? category! : 'all';
  });
  const [sellerProducts, setSellerProducts] = useState<StorefrontProduct[]>([]);
  const [priceLimit, setPriceLimit] = useState('all');
  const [metalFilter, setMetalFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('featured');
  const [sellerProductsUnavailable, setSellerProductsUnavailable] = useState(false);
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();

  useEffect(() => {
    let cancelled = false;
    fetch(`${API}/catalog/seller-products`)
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Could not load seller products.');
        return result as StorefrontProduct[];
      })
      .then(items => { if (!cancelled) setSellerProducts(items); })
      .catch(() => { if (!cancelled) setSellerProductsUnavailable(true); });
    return () => { cancelled = true; };
  }, []);

  const allProducts = useMemo(() => [...products, ...sellerProducts], [sellerProducts]);
  const metalOf = (product: StorefrontProduct) => product.metalType?.toLowerCase() || product.details?.find(detail => /gold|platinum|silver/i.test(detail))?.match(/gold|platinum|silver/i)?.[0]?.toLowerCase() || '';
  const metalOptions = [...new Set(allProducts.map(metalOf).filter(Boolean))].sort();
  const filteredProducts = allProducts.filter(product => {
    const categoryMatch = filter === 'all' || product.category === filter;
    const limit = priceLimit === 'all' ? Infinity : Number(priceLimit);
    return categoryMatch && product.price <= limit && (metalFilter === 'all' || metalOf(product) === metalFilter);
  });
  const sortedProducts = [...filteredProducts].sort((a, b) => sortOrder === 'price-low' ? a.price - b.price : sortOrder === 'price-high' ? b.price - a.price : 0);
  const categoryCount = (category: string) => category === 'all' ? allProducts.length : allProducts.filter(product => product.category === category).length;

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 pb-24 pt-28 text-[#29251f] sm:px-6 md:px-8 md:pt-32">
      <div className="mx-auto max-w-[1440px]">
        <section className="grid overflow-hidden border-y border-[#ded8cc] bg-[#f1eee7] lg:min-h-[430px] lg:grid-cols-[.88fr_1.12fr]">
          <div className="flex flex-col justify-center px-5 py-11 sm:px-10 md:px-16 lg:py-16">
            <p className="inline-flex items-center gap-2 text-[9px] font-medium uppercase tracking-[.29em] text-[#927b51]"><Sparkles size={12}/> The Shine collection</p>
            <h1 className="mt-6 max-w-xl font-serif text-[46px] leading-[.95] tracking-[-.045em] sm:text-6xl xl:text-[76px]">A quieter kind<br/>of <em className="font-normal text-[#927b51]">statement.</em></h1>
            <p className="mt-5 max-w-sm text-[13px] leading-6 text-[#716b60]">Fine jewellery, chosen for its lasting detail. Find the piece that feels unmistakably yours.</p>
            <div className="mt-9 flex items-center gap-4"><span className="h-px w-12 bg-[#ad966d]"/><span className="text-[9px] uppercase tracking-[.22em] text-[#796d55]">{allProducts.length} pieces · crafted to keep</span></div>
          </div>
          <div className="relative min-h-[270px] overflow-hidden bg-[#e7e4dc] lg:min-h-full">
            {allProducts[0] && <>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_56%_45%,rgba(255,255,255,.94),rgba(231,228,220,.16)_62%,rgba(212,206,194,.38))]"/>
              <img src={allProducts[0].largeImage || allProducts[0].image} alt={`${allProducts[0].name}, ${allProducts[0].category} fine jewellery`} className="absolute inset-0 h-full w-full object-contain p-7 mix-blend-multiply sm:p-12 lg:p-14"/>
              <div className="absolute bottom-5 left-5 border-l border-[#9d875e] bg-[#f5f2eb]/75 py-2 pl-3 pr-5 backdrop-blur-sm sm:bottom-8 sm:left-8"><p className="text-[8px] uppercase tracking-[.2em] text-[#8d7750]">Featured piece</p><p className="mt-1 font-serif text-base text-[#423b30]">{allProducts[0].name}</p></div>
            </>}
          </div>
        </section>

        <nav aria-label="Jewellery categories" className="-mx-4 mt-6 flex snap-x items-center gap-6 overflow-x-auto border-b border-[#e5dfd4] px-4 pb-3 sm:mx-0 sm:mt-9 sm:px-0">
          {categories.map(category => <button key={category} onClick={() => setFilter(category)} className={cn('relative flex shrink-0 items-center gap-2 pb-2 text-[9px] font-semibold uppercase tracking-[.18em] transition', filter === category ? 'text-[#342e24]' : 'text-[#958d80] hover:text-[#51483b]')}>
            {category === 'all' ? 'All pieces' : category.replace('-', ' ')}<span className="text-[8px] text-[#9d8b6b]">{categoryCount(category)}</span>{filter === category && <span className="absolute inset-x-0 -bottom-[13px] h-px bg-[#90764b]"/>}
          </button>)}
        </nav>

        <section aria-label="Filter jewellery" className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-[#e5dfd4] py-4 sm:mb-8">
          <div className="flex items-center gap-2 text-[#86744f]"><SlidersHorizontal size={13}/><span className="text-[8px] font-semibold uppercase tracking-[.2em]">Filter</span></div>
          <div className="flex w-full flex-1 flex-wrap gap-3 sm:w-auto sm:gap-5">
            <label className="flex min-h-11 flex-1 items-center justify-between gap-2 border border-[#e5dfd4] bg-[#f7f4ed] px-3 text-[9px] uppercase tracking-widest text-[#81796e] sm:min-h-0 sm:flex-none sm:border-0 sm:bg-transparent sm:px-0">Price<select value={priceLimit} onChange={event => setPriceLimit(event.target.value)} className="min-h-10 min-w-24 border-0 border-b border-[#d8d0c2] bg-transparent px-1 py-1.5 text-[11px] normal-case tracking-normal text-[#342f28] outline-none focus:border-[#90764b]"><option value="all">Any price</option><option value="10000">Up to ₹10,000</option><option value="25000">Up to ₹25,000</option><option value="50000">Up to ₹50,000</option><option value="100000">Up to ₹1,00,000</option></select></label>
            <label className="flex min-h-11 flex-1 items-center justify-between gap-2 border border-[#e5dfd4] bg-[#f7f4ed] px-3 text-[9px] uppercase tracking-widest text-[#81796e] sm:min-h-0 sm:flex-none sm:border-0 sm:bg-transparent sm:px-0">Metal<select value={metalFilter} onChange={event => setMetalFilter(event.target.value)} className="min-h-10 min-w-24 border-0 border-b border-[#d8d0c2] bg-transparent px-1 py-1.5 text-[11px] capitalize tracking-normal text-[#342f28] outline-none"><option value="all">All metals</option>{metalOptions.map(metal => <option key={metal} value={metal}>{metal}</option>)}</select></label>
          </div>
          <button onClick={() => { setFilter('all'); setPriceLimit('all'); setMetalFilter('all'); setSortOrder('featured'); }} className="text-[8px] uppercase tracking-[.17em] text-[#897653] underline underline-offset-4">Reset</button>
        </section>

        {sellerProductsUnavailable && <p className="mb-5 border border-[#e8e1d5] bg-[#fbf9f4] p-3 text-xs text-[#796f5f]">Some independent seller pieces may be unavailable until the catalogue reconnects.</p>}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[8px] uppercase tracking-[.24em] text-[#927b51]">Considered pieces</p><h2 className="mt-1 font-serif text-2xl tracking-tight">{filteredProducts.length} pieces</h2></div><label className="flex min-h-10 items-center gap-2 text-[8px] uppercase tracking-[.17em] text-[#81796e]">Sort by<select value={sortOrder} onChange={event => setSortOrder(event.target.value)} className="min-h-10 border-0 border-b border-[#d8d0c2] bg-transparent px-1 py-2 text-[11px] text-[#342f28] outline-none"><option value="featured">Curated</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-7 sm:gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {sortedProducts.map((product, index) => {
            const imageRatio = index === 0 ? 'aspect-[4/4.7] sm:aspect-[1.65/1] xl:aspect-[4/4.7]' : 'aspect-[4/4.7]';
            return <article key={product.id} className={cn('group relative overflow-hidden border border-[#ded7cb] bg-[#fbfaf6] shadow-[0_5px_20px_rgba(57,48,34,.045)] transition duration-500 hover:-translate-y-1 hover:border-[#c7b894] hover:shadow-[0_16px_38px_rgba(57,48,34,.12)]', index === 0 && 'sm:col-span-2 xl:col-span-1')}>
              <div className="relative p-2.5 sm:p-3">
                <Link href={`/product/${encodeURIComponent(product.id)}`} className="block">
                  <div className={cn('relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,#fffefa_0%,#f2efe8_57%,#e9e4d9_100%)]', imageRatio)}>
                    <div className="pointer-events-none absolute inset-3 border border-white/55"/>
                    <span className="absolute left-5 top-5 z-10 text-[8px] font-medium uppercase tracking-[.2em] text-[#887958]">Shine no. {String(index + 1).padStart(2, '0')}</span>
                    <img src={product.largeImage || product.image} alt={`${product.name}, ${product.category} fine jewellery`} className="h-full w-full object-contain p-5 mix-blend-multiply transition duration-700 group-hover:scale-[1.055] sm:p-7" loading={index > 5 ? 'lazy' : 'eager'} onError={event => { event.currentTarget.src = '/img/product1.jpeg'; }}/>
                    <div className="absolute inset-x-3 bottom-3 flex translate-y-2 items-end justify-between bg-gradient-to-t from-[#29251f]/65 via-[#29251f]/25 to-transparent px-3 pb-3 pt-12 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><span className="text-[8px] uppercase tracking-[.16em] text-white">Discover the details</span><span className="grid h-8 w-8 place-items-center rounded-full bg-[#f5f0e6] text-[#56472c]"><ArrowUpRight size={15}/></span></div>
                  </div>
                </Link>
                <button type="button" aria-label={`${isInWishlist(product.id) ? 'Remove from' : 'Add to'} wishlist: ${product.name}`} onClick={() => toggleWishlist(product.id)} className="absolute right-5 top-5 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/70 bg-[#fbfaf7]/90 text-[#514a3d] shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white"><Heart className={cn('h-4 w-4 transition-colors', isInWishlist(product.id) ? 'fill-[#9a704f] text-[#9a704f]' : 'text-[#514a3d]')}/></button>
              </div>
              <div className="px-3 pb-3 pt-1 sm:px-5 sm:pb-5"><p className="text-[8px] uppercase tracking-[.16em] text-[#9a8154]">{product.category.replace('-', ' ')}</p><h3 className="mt-1 min-h-10 font-serif text-base leading-tight text-[#302b25] sm:min-h-0 sm:text-[22px]">{product.name}</h3><p className="mt-2 font-serif text-lg leading-none text-[#443a2b] sm:text-xl">{formatPrice(product.price)}</p><div className="mt-2 flex min-h-6 flex-wrap items-center gap-1">{[metalOf(product), product.details?.[0]].filter(Boolean).slice(0, 2).map((detail, detailIndex) => <span key={`${detail}-${detailIndex}`} className="border border-[#e8e1d5] bg-[#f5f2eb] px-1.5 py-1 text-[7px] uppercase tracking-wider text-[#776d5b] sm:px-2 sm:text-[8px]">{detail}</span>)}</div><button type="button" onClick={() => addToCart(product)} className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 bg-[#302b25] px-2 text-[8px] font-semibold uppercase tracking-[.13em] text-white transition hover:bg-[#51473a] sm:min-h-11 sm:text-[9px]"><ShoppingBag className="h-3.5 w-3.5"/>Add to bag</button><Link href={`/product/${encodeURIComponent(product.id)}`} className="mt-2 flex min-h-9 items-center justify-between border-t border-[#e9e3d9] pt-2 text-[8px] font-semibold uppercase tracking-[.16em] text-[#655638] transition group-hover:text-[#92764a]"><span>View details</span><ArrowUpRight size={14}/></Link></div>
            </article>;
          })}
        </div>
        {sortedProducts.length === 0 && <div className="border-y border-[#e5dfd4] py-20 text-center"><p className="font-serif text-2xl text-[#635b4f]">No pieces match this selection.</p><p className="mt-2 text-xs text-[#82796e]">Try widening your price range or selecting another metal.</p><button onClick={() => { setFilter('all'); setPriceLimit('all'); setMetalFilter('all'); }} className="mt-5 border-b border-[#786341] pb-1 text-[9px] font-semibold uppercase tracking-widest text-[#786341]">View the full collection</button></div>}
      </div>
    </main>
  );
}
