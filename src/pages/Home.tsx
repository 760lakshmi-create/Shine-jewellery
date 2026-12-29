import React, { useEffect, useRef, useState } from 'react';
import { products, formatPrice } from '@/data/products';
import { Link } from 'wouter';
import { ArrowRight, Heart, ShoppingBag, X, Gem, ShieldCheck, Truck, Star, MessageCircle } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/utils';

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={cn('transition-all duration-700 ease-out motion-reduce:transition-none', visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0', className)}>{children}</div>;
}

export default function Home() {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [quickView, setQuickView] = useState<typeof products[number] | null>(null);
  const [styleFinderOpen, setStyleFinderOpen] = useState(false);
  const [finderMood, setFinderMood] = useState<'Everyday' | 'Celebration' | 'Statement' | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const featuredProducts = products.slice(0, 4);
  const finderCategories: Record<'Everyday' | 'Celebration' | 'Statement', string[]> = {
    Everyday: ['rings', 'bracelets'], Celebration: ['earrings', 'necklaces'], Statement: ['high-jewelry'],
  };
  const finderProducts = finderMood ? products.filter(product => finderCategories[finderMood].includes(product.category.toLowerCase())).slice(0, 3) : [];

  return (
    <main className="min-h-screen w-full pt-[64px]">
      <section className="relative isolate grid min-h-[680px] overflow-hidden bg-[#101923] text-[#f8f4ed] lg:min-h-[min(790px,calc(100svh-76px))] lg:grid-cols-[.88fr_1.12fr]">
        <div className="pointer-events-none absolute -left-40 -top-48 -z-10 h-[34rem] w-[34rem] rounded-full border border-[#d6bd85]/10" />
        <div className="pointer-events-none absolute -left-24 -top-32 -z-10 h-[23rem] w-[23rem] rounded-full border border-[#d6bd85]/10" />
        <div className="relative z-10 flex flex-col justify-center px-7 pb-14 pt-24 sm:px-12 md:px-16 lg:px-[clamp(3rem,7vw,8rem)] lg:py-20">
          <div className="mb-8 flex items-center gap-3 text-[9px] font-medium uppercase tracking-[.34em] text-[#d7c28e]">
            <span className="h-px w-9 bg-[#d7c28e]" /> The heirloom edit <span className="text-white/35">/</span> 2026
          </div>
          <h1 className="max-w-xl font-hero-display text-[clamp(4.4rem,8vw,8rem)] font-light leading-[.84] tracking-[-.015em] text-[#fbf8f1]">
            <span className="block text-[.48em] font-normal uppercase tracking-[.2em] text-[#f8f4ed]/85">A little</span><em className="mt-1 block text-[1.08em] font-normal italic leading-[.84] tracking-[-.02em] text-[#e1ca91] drop-shadow-[0_4px_22px_rgba(225,202,145,.12)]">forever</em><span className="mt-3 inline-flex items-center gap-3 text-[.46em] font-light tracking-[.16em] text-[#f8f4ed]/90"><span className="h-px w-7 bg-[#d8c18a]/80" />to keep.</span>
          </h1>
          <p className="mb-9 mt-9 max-w-sm text-sm leading-7 text-[#e1ded6]/75 md:text-base">Jewellery made for the moments that become part of your story. Find the piece that feels like yours.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/collections" className="group inline-flex items-center gap-7 bg-[#d8c18a] px-6 py-[18px] text-[9px] font-semibold uppercase tracking-[.2em] text-[#171b1e] shadow-[0_12px_32px_rgba(0,0,0,.2)] transition-all duration-500 ease-out hover:-translate-y-0.5 hover:bg-[#f0dfb7]">Explore the collection <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
            <button type="button" onClick={() => { setFinderMood(null); setStyleFinderOpen(true); }} className="border-b border-white/35 pb-2 text-[9px] font-semibold uppercase tracking-[.18em] text-white/80 transition-colors duration-500 ease-out hover:border-[#d8c18a] hover:text-[#d8c18a]">Find your piece</button>
          </div>
          <div className="mt-14 flex items-center gap-3 text-[8px] uppercase tracking-[.2em] text-white/45 lg:mt-20"><span className="h-px w-10 bg-[#d8c18a]/70" /> Thoughtfully made, meant to be kept</div>
        </div>
        <div className="relative min-h-[470px] overflow-hidden bg-[#101923] lg:min-h-0 lg:p-8 xl:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,rgba(43,74,101,.65),transparent_62%)]" />
          <div className="hero-shape-morph hero-image-float absolute inset-x-[12%] top-7 bottom-28 overflow-hidden border border-[#d8c18a]/65 bg-[#17232d] shadow-[0_28px_70px_rgba(0,0,0,.35),0_0_48px_rgba(216,193,138,.10)] lg:inset-x-[18%] lg:top-8 lg:bottom-32 xl:inset-x-[19%] xl:top-10 xl:bottom-36">
            <img src="/img/header.jpg" alt="A close view of fine jewellery from the Shine collection" className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[1400ms] hover:scale-[1.025]" />
            <img src="/video/mav.mp4.gif" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#101923]/45 via-transparent to-[#101923]/10" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101923]/55 via-transparent to-[#101923]/15" />
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10"><svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-full w-full fill-[#f7f4ed]"><path d="M0 32 C25 32 25 0 50 0 C75 0 75 32 100 32 L100 40 L0 40 Z" /></svg></div>
      </section>

      <section id="signature-collection" className="mx-auto max-w-[1440px] bg-[#f7f4ed] px-4 py-20 md:px-8 md:py-28">
        <Reveal>
          <div className="mb-16 grid justify-items-center gap-8 border-b border-[#d9d1c3] pb-12 text-center md:mb-20 md:pb-16">
            <div>
              <p className="mb-5 flex items-center justify-center gap-3 text-[9px] font-semibold uppercase tracking-[.28em] text-[#927b51]"><span className="h-px w-8 bg-[#aa925f]" /> A study in detail <span className="text-[#b5ab99]">01 / 04</span><span className="h-px w-8 bg-[#aa925f]" /></p>
              <h2 className="font-serif text-[clamp(3.6rem,6.5vw,6.5rem)] leading-[.86] tracking-[-.055em] text-[#242a2d]">The <em className="font-normal text-[#9b8050]">signature</em><br />collection<span className="text-[#aa925f]">.</span></h2>
              <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-[#716c62]">Distinctive pieces with quiet presence, chosen for the moments you want to keep close.</p>
            </div>
            <Link href="/collections" className="group inline-flex h-fit items-center gap-4 border-b border-[#927b51]/60 pb-3 text-[9px] font-semibold uppercase tracking-[.18em] text-[#5c503a] transition hover:border-[#927b51] hover:text-[#927b51]">View all pieces <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" /></Link>
          </div>
        </Reveal>
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product, index) => <Reveal key={product.id} delay={index * 90}><div className="group relative">
            <button onClick={() => toggleWishlist(product.id)} aria-label={`${isInWishlist(product.id) ? 'Remove from' : 'Add to'} wishlist: ${product.name}`} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/70 bg-[#fbfaf7]/90 text-foreground shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white"><Heart className={cn('h-4 w-4 transition-colors', isInWishlist(product.id) ? 'fill-primary text-primary' : 'text-foreground')} /></button>
            <div className="relative mb-4 aspect-[4/5] overflow-hidden border border-[#e5ded2] bg-[radial-gradient(ellipse_at_50%_42%,#fffefa_0%,#f1eee7_58%,#e8e3d8_100%)]">
              <span className="absolute left-4 top-4 z-[1] text-[8px] uppercase tracking-[.2em] text-[#84724e]">Shine no. {String(index + 1).padStart(2, '0')}</span>
              <Link href={`/product/${product.id}`} aria-label={`View ${product.name}`} className="absolute inset-0 block overflow-hidden"><img src={product.image} alt={`${product.name}, ${product.category} fine jewellery`} className="h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-[1.045] sm:p-6" /><div className="absolute inset-0 bg-black/0 transition-colors duration-500 group-hover:bg-black/5" /></Link>
              <div className="absolute inset-x-3 bottom-3 flex translate-y-3 gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <button type="button" onClick={() => setQuickView(product)} className="flex-1 bg-[#fbfaf7] px-3 py-3 text-[9px] font-semibold uppercase tracking-[.17em] text-[#332d23] shadow-sm hover:bg-white">Quick view</button>
                <button type="button" aria-label={`Add ${product.name} to bag`} onClick={() => addToCart(product)} className="grid w-12 place-items-center bg-[#302b25] text-white shadow-sm transition hover:bg-[#51473a]"><ShoppingBag className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex items-start justify-between gap-3 border-b border-[#e7e1d7] pb-3"><div><h3 className="mb-1 font-serif text-xl leading-tight">{product.name}</h3><p className="text-[8px] uppercase tracking-[.18em] text-[#897b61]">{product.category}</p></div><span className="shrink-0 pt-1 font-serif text-sm text-[#564b37]">{formatPrice(product.price)}</span></div>
            <Link href={`/product/${product.id}`} className="mt-3 flex items-center justify-between text-[8px] font-semibold uppercase tracking-[.2em] text-[#786341]">Discover this piece <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" /></Link>
          </div></Reveal>)}
        </div>
      </section>

      <Reveal><section className="relative overflow-hidden bg-gradient-to-br from-[#101923] via-[#17232d] to-[#223448] py-20 text-[#f8f4ed] md:py-28">
        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full border border-[#d4ba83]/10" /><div className="pointer-events-none absolute -right-4 -top-12 h-56 w-56 rounded-full border border-[#d4ba83]/10" />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 md:grid-cols-2 md:gap-16 md:px-8">
          <div className="relative order-2 aspect-[4/3] overflow-hidden border border-white/10 bg-[#17232d] md:order-1 md:aspect-[4/4.4]"><img src="/img/we-make1.jpg" alt="Jewellery artisans handcrafting a fine jewellery piece at the SHINE atelier" className="h-full w-full object-cover transition duration-700 hover:scale-[1.025]" /><span className="absolute bottom-4 left-4 border-l border-[#ddc58e] bg-black/35 px-3 py-2 text-[8px] uppercase tracking-[.2em] text-[#f3e7cb] backdrop-blur-sm">Made with intention</span></div>
          <div className="order-1 md:order-2 md:pl-4"><span className="mb-6 block text-[9px] uppercase tracking-[.28em] text-[#d0b57d]">01 / Savoir-faire</span><h2 className="mb-6 font-serif text-[42px] leading-[1.02] tracking-[-.03em] md:text-6xl">Born in fire.<br /><em className="font-normal text-[#dfc995]">Perfected by hand.</em></h2><p className="mb-8 max-w-lg font-serif text-base leading-7 text-[#e0dbd1]/80 md:text-lg">Behind every SHINE creation is a lineage of master craftsmen. We source only the top 1% of the world’s diamonds, shaping them in our ateliers to maximize their innate fire and brilliance.<br /><br />A dedication to perfection that takes hundreds of hours, invisible to the eye but undeniable to the heart.</p><Link href="/about" className="group inline-flex items-center gap-4 border-b border-[#dfc995]/55 pb-2 text-[9px] font-semibold uppercase tracking-[.2em] text-[#f4e8cd] transition hover:border-[#f4e8cd]">Discover our craft <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link></div>
        </div>
      </section></Reveal>

      <Reveal><section id="client-reviews" className="bg-[#f7f4ed] px-5 py-20 text-[#252820] md:py-28"><div className="mx-auto max-w-5xl text-center">
        <p className="text-[9px] font-semibold uppercase tracking-[.28em] text-[#927b51]">A little note means a lot</p><h2 className="mt-4 font-serif text-5xl tracking-[-.04em] md:text-7xl">Your experience,<br /><em className="font-normal text-[#9b8050]">in your words.</em></h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#716c62]">We would love to hear about your SHINE piece or visit. Leave a quick rating, then share the details with our client care team.</p>
        <div className="mt-8 flex justify-center gap-2" aria-label="Choose a rating">{[1, 2, 3, 4, 5].map(rating => <button key={rating} type="button" aria-label={`${rating} star${rating === 1 ? '' : 's'}`} aria-pressed={reviewRating === rating} onClick={() => setReviewRating(rating)} className="p-1 text-[#9b8050] transition hover:scale-110"><Star className={`h-7 w-7 ${rating <= reviewRating ? 'fill-[#c6a765]' : 'fill-transparent'}`} strokeWidth={1.4} /></button>)}</div>
        <p className="mt-2 min-h-5 text-xs text-[#827968]">{reviewRating ? `Your rating: ${reviewRating} out of 5` : 'Select a star rating'}</p><Link href="/contact" className="group mt-7 inline-flex items-center gap-3 border-b border-[#927b51] pb-2 text-[9px] font-semibold uppercase tracking-[.2em] text-[#6f5830] transition hover:text-[#927b51]">Share your review <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
        <div className="mt-14 grid gap-4 border-t border-[#ddd4c4] pt-8 sm:grid-cols-3">{[{ label: 'BIS Hallmarked', icon: ShieldCheck }, { label: 'IGI Certified', icon: Gem }, { label: 'Insured Delivery', icon: Truck }].map(({ label, icon: Icon }) => <div key={label} className="flex items-center justify-center gap-3 py-2 text-[9px] uppercase tracking-[.16em] text-[#665d4e]"><Icon className="h-4 w-4 text-[#927b51]" strokeWidth={1.5} />{label}</div>)}</div>
      </div></section></Reveal>

      <Reveal><section className="relative flex min-h-[620px] w-full items-center overflow-hidden bg-[#29251f] md:min-h-[760px]"><div className="absolute inset-0"><img src="/img/fasion1.jpg" alt="Model wearing fine SHINE jewellery for a wedding celebration" className="h-full w-full object-cover object-center" /><div className="absolute inset-0 bg-gradient-to-r from-[#1e1b18]/70 via-[#1e1b18]/20 to-transparent" /><div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" /></div>
        <div className="relative z-10 w-full max-w-[1440px] px-6 py-16 text-white sm:px-10 md:px-16 lg:px-24"><div className="max-w-xl border-l border-[#dec58e] pl-5 sm:pl-8"><p className="mb-5 text-[9px] uppercase tracking-[.28em] text-[#f1dfb6]">For the day that becomes a memory</p><h2 className="font-serif text-5xl leading-[.98] tracking-[-.035em] sm:text-6xl md:text-7xl">The wedding<br /><em className="font-normal text-[#edd9a9]">edit.</em></h2><p className="mt-5 max-w-sm text-sm leading-6 text-white/85">A little light for the beginning of forever.</p><Link href="/collections?category=high-jewelry" className="group mt-8 inline-flex items-center gap-4 bg-[#f0dfb9] px-5 py-4 text-[9px] font-semibold uppercase tracking-[.19em] text-[#30291e] transition hover:bg-white">Discover bridal pieces <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" /></Link></div></div>
      </section></Reveal>

      <Reveal><section className="bg-[#17232d] px-5 py-16 text-[#f8f4ed] md:py-20"><div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-7 border-y border-[#d8c18a]/25 py-8 md:flex-row md:items-center md:py-10"><div className="flex items-start gap-4"><span className="mt-1 grid h-11 w-11 shrink-0 place-items-center border border-[#d8c18a]/40 text-[#d8c18a]"><MessageCircle className="h-5 w-5" /></span><div><p className="text-[9px] uppercase tracking-[.25em] text-[#d8c18a]">Feedback is always welcome</p><h2 className="mt-2 font-serif text-3xl md:text-4xl">Help us make the next visit even better.</h2></div></div><Link href="/contact" className="group inline-flex shrink-0 items-center gap-4 bg-[#d8c18a] px-5 py-4 text-[9px] font-semibold uppercase tracking-[.18em] text-[#171b1e] transition hover:bg-[#f0dfb7]">Send feedback <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link></div></section></Reveal>

      <Reveal><section className="bg-[#f7f4ed] px-5 py-20 text-center md:py-28"><p className="text-[9px] font-semibold uppercase tracking-[.28em] text-[#927b51]">Personal service, by appointment</p><h2 className="mx-auto mt-4 max-w-3xl font-serif text-5xl leading-[.9] tracking-[-.045em] text-[#242a2d] md:text-7xl">A closer look<br /><em className="font-normal text-[#9b8050]">starts here.</em></h2><p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#716c62]">Visit the SHINE team for a private viewing, thoughtful guidance, or a conversation about a piece made just for you.</p><Link href="/contact" className="group mt-8 inline-flex items-center gap-6 bg-[#101923] px-6 py-[18px] text-[9px] font-semibold uppercase tracking-[.19em] text-[#f8f4ed] transition hover:bg-[#8a6d38]">Contact the Maison <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link></section></Reveal>

      {styleFinderOpen && <div className="fixed inset-0 z-[80] grid place-items-center bg-[#0a1118]/75 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) setStyleFinderOpen(false); }}><section role="dialog" aria-modal="true" aria-label="Style Finder" className="relative w-full max-w-3xl border border-[#d8c18a]/35 bg-[#f8f5ed] p-6 text-[#252820] shadow-2xl sm:p-10">
        <button type="button" aria-label="Close Style Finder" onClick={() => setStyleFinderOpen(false)} className="absolute right-4 top-4 grid h-9 w-9 place-items-center border border-[#d9d1c3] transition hover:border-[#8a6d38] hover:text-[#8a6d38]"><X className="h-4 w-4" /></button><p className="text-[9px] uppercase tracking-[.28em] text-[#8a6d38]">A little help finding your forever piece</p><h2 className="mt-3 font-serif text-4xl sm:text-5xl">The Style Finder</h2>
        {!finderMood ? <><p className="mt-3 text-sm text-[#716c62]">What kind of moment are you choosing for?</p><div className="mt-7 grid gap-3 sm:grid-cols-3">{(['Everyday', 'Celebration', 'Statement'] as const).map((mood, index) => <button key={mood} type="button" onClick={() => setFinderMood(mood)} className="group border border-[#ded7ca] bg-white/60 p-5 text-left transition hover:border-[#8a6d38] hover:bg-[#f0ebdf]"><span className="font-serif text-2xl italic text-[#9b8050]">0{index + 1}</span><span className="mt-4 block text-[10px] font-semibold uppercase tracking-[.18em]">{mood}</span><span className="mt-2 block text-xs leading-5 text-[#716c62]">{mood === 'Everyday' ? 'Quiet pieces to keep close.' : mood === 'Celebration' ? 'A little light for a special day.' : 'Distinctive pieces with presence.'}</span></button>)}</div></> : <><div className="mt-5 flex items-center justify-between border-b border-[#ded7ca] pb-3"><p className="text-sm text-[#716c62]">A few pieces for your <span className="font-medium text-[#8a6d38]">{finderMood.toLowerCase()}</span> moments</p><button type="button" onClick={() => setFinderMood(null)} className="text-[9px] uppercase tracking-[.16em] text-[#8a6d38] hover:text-[#60491f]">Change mood</button></div><div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">{finderProducts.map(product => <Link key={product.id} href={`/product/${product.id}`} onClick={() => setStyleFinderOpen(false)} className="group border border-[#ded7ca] bg-white/70 p-3 transition hover:border-[#8a6d38]"><img src={product.image} alt={`${product.name}, ${product.category} fine jewellery`} className="aspect-square w-full bg-[#f1eee7] object-contain p-3 mix-blend-multiply" /><span className="mt-3 block font-serif text-lg group-hover:text-[#8a6d38]">{product.name}</span><span className="mt-1 block text-xs text-[#716c62]">{formatPrice(product.price)}</span></Link>)}</div></>}
      </section></div>}

      {quickView && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4" onMouseDown={event => { if (event.target === event.currentTarget) setQuickView(null); }}><section role="dialog" aria-modal="true" aria-label={`Quick view: ${quickView.name}`} className="relative grid w-full max-w-2xl overflow-hidden bg-background md:grid-cols-2"><button aria-label="Close quick view" onClick={() => setQuickView(null)} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center bg-white/90"><X className="h-4 w-4" /></button><img src={quickView.image} alt={quickView.name} className="h-64 w-full object-cover md:h-full" /><div className="flex flex-col justify-center p-6 md:p-8"><p className="text-[10px] uppercase tracking-[0.2em] text-primary">Curated signature</p><h2 className="mt-3 font-serif text-3xl">{quickView.name}</h2><p className="mt-3 text-lg">{formatPrice(quickView.price)}</p><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{quickView.description}</p><button onClick={() => { addToCart(quickView); setQuickView(null); }} className="mt-7 inline-flex items-center justify-center gap-2 bg-primary px-5 py-4 text-xs uppercase tracking-[0.18em] text-primary-foreground"><ShoppingBag className="h-4 w-4" />Add to Bag</button><Link onClick={() => setQuickView(null)} href={`/product/${quickView.id}`} className="mt-4 text-center text-[10px] uppercase tracking-widest underline underline-offset-4">View full details</Link></div></section></div>}
    </main>
  );
}












