import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';

import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';

import Home from '@/pages/Home';
import Collections from '@/pages/Collections';
import ProductDetail from '@/pages/ProductDetail';
import Checkout from '@/pages/Checkout';
import About from '@/pages/About';
import HighJewelry from '@/pages/HighJewelry';
import Journal from '@/pages/Journal';
import JournalArticle from '@/pages/JournalArticle';
import DiamondGuide from '@/pages/DiamondGuide';
import Gifting from '@/pages/Gifting';
import Contact from '@/pages/Contact';
import Bespoke from '@/pages/Bespoke';
import Wishlist from '@/pages/Wishlist';
import Signup from '@/pages/Signup';
import Login from '@/pages/Login';
import Profile from '@/pages/Profile';
import { AuthProvider } from '@/context/AuthContext';
import AdminDashboard from '@/pages/AdminDashboard';
import AdminLogin from '@/pages/AdminLogin';
import DeliveryDashboard from '@/pages/DeliveryDashboard';
import SellerDashboard from '@/pages/SellerDashboard';
import OrderTracking from '@/pages/OrderTracking';
import OrderHistory from '@/pages/OrderHistory';
import { products } from '@/data/products';
import { articles } from '@/pages/Journal';
import { updatePageMetadata } from '@/lib/seo';

const queryClient = new QueryClient();

const pageMetadata: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Fine Jewellery & Heirloom Pieces | SHINE',
    description: 'Discover fine jewellery by SHINE, thoughtfully crafted for the moments that become part of your story.',
  },
  '/collections': {
    title: 'Shop Fine Jewellery Collections | SHINE',
    description: 'Explore SHINE necklaces, rings, bracelets and more, selected for timeless style and everyday meaning.',
  },
  '/high-jewelry': {
    title: 'High Jewellery Masterpieces | SHINE',
    description: 'Discover exceptional high jewellery creations from SHINE, shaped by considered design and skilled craftsmanship.',
  },
  '/about': {
    title: 'Our Legacy & Craftsmanship | SHINE',
    description: 'Learn about SHINE, our approach to fine jewellery, and the craftsmanship behind every creation.',
  },
  '/gifting': {
    title: 'Fine Jewellery Gift Guide | SHINE',
    description: 'Find fine jewellery gifts for anniversaries, proposals and everyday moments with SHINE’s curated guide.',
  },
  '/bespoke': {
    title: 'Bespoke Jewellery Commissions | SHINE',
    description: 'Begin a personal jewellery commission with SHINE and explore the journey from inspiration to finished piece.',
  },
  '/diamond-guide': {
    title: 'Diamond Guide | SHINE Fine Jewellery',
    description: 'Explore SHINE’s guide to diamond details, quality and the characteristics that make each stone unique.',
  },
  '/contact': {
    title: 'Contact SHINE | Jewellery Enquiries',
    description: 'Contact the SHINE team for help with fine jewellery, appointments, orders and boutique enquiries.',
  },
  '/journal': {
    title: 'The SHINE Journal | Jewellery & Craft',
    description: 'Read stories from SHINE on fine jewellery, craftsmanship, heritage, diamond care and personal style.',
  },
  '/checkout': {
    title: 'Secure Checkout | SHINE',
    description: 'Review your SHINE jewellery selection and complete your order through our secure checkout.',
  },
  '/wishlist': {
    title: 'Your Jewellery Wishlist | SHINE',
    description: 'View the fine jewellery pieces you have saved to your SHINE wishlist.',
  },
  '/signup': {
    title: 'Create Your SHINE Account',
    description: 'Create a SHINE account to manage your profile, jewellery orders and saved pieces.',
  },
  '/login': {
    title: 'Sign In to SHINE',
    description: 'Sign in to your SHINE account to view your profile, saved jewellery and order updates.',
  },
  '/profile': {
    title: 'Your SHINE Profile',
    description: 'Manage your SHINE account details and preferences.',
  },
  '/order-history': {
    title: 'Your SHINE Orders',
    description: 'Review your SHINE order history and follow the progress of your jewellery deliveries.',
  },
  '/admin': {
    title: 'Store Administration | SHINE',
    description: 'Manage the SHINE jewellery store.',
  },
  '/admin-login': {
    title: 'Administrator Sign In | SHINE',
    description: 'Sign in to the SHINE store administration dashboard.',
  },
  '/delivery': {
    title: 'Delivery Partner Portal | SHINE',
    description: 'Access the SHINE delivery partner portal to manage delivery tasks.',
  },
  '/seller': {
    title: 'Seller Portal | SHINE',
    description: 'Access the SHINE seller portal to manage jewellery listings and orders.',
  },
};

function getPageMetadata(path: string) {
  if (path.startsWith('/product/')) {
    const productId = path.slice('/product/'.length);
    const product = products.find(item => item.id === productId);
    return product
      ? {
          title: `${product.name} | ${product.category.replaceAll('-', ' ')} Jewellery | SHINE`,
          description: product.description,
        }
      : {
          title: 'Fine Jewellery Piece | SHINE',
          description: 'Explore fine jewellery from SHINE, thoughtfully selected for lasting style.',
        };
  }

  if (path.startsWith('/journal/')) {
    const article = articles.find(item => `/journal/${item.slug}` === path);
    return article
      ? {
          title: `${article.title} | The SHINE Journal`,
          description: article.excerpt,
        }
      : {
          title: 'Journal Story | The SHINE Journal',
          description: 'Discover stories on fine jewellery, craftsmanship and style from the SHINE Journal.',
        };
  }

  if (path.startsWith('/track-order/')) {
    return {
      title: 'Track Your Jewellery Order | SHINE',
      description: 'Check the latest delivery updates for your SHINE jewellery order.',
    };
  }

  return pageMetadata[path] || {
    title: 'Page Not Found | SHINE',
    description: 'The page you are looking for could not be found. Explore fine jewellery at SHINE.',
  };
}

function usePageMetadata(path: string) {
  useEffect(() => {
    const { title, description } = getPageMetadata(path);
    updatePageMetadata(title, description);
  }, [path]);
}

function Router() {
  const [location] = useLocation();
  usePageMetadata(location);
  const isAdminArea = location === '/admin' || location === '/admin-login' || location === '/delivery' || location === '/seller';

  if (isAdminArea) {
    return <main className="min-h-screen"><Switch><Route path="/admin-login" component={AdminLogin} /><Route path="/admin" component={AdminDashboard} /><Route path="/delivery" component={DeliveryDashboard} /><Route path="/seller" component={SellerDashboard} /></Switch></main>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <CartDrawer />
      <main className="flex-grow">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/collections" component={Collections} />
          <Route path="/product/:id" component={ProductDetail} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/track-order/:id" component={OrderTracking} />
          <Route path="/about" component={About} />
          
          <Route path="/high-jewelry" component={HighJewelry} />
          <Route path="/journal" component={Journal} />
          <Route path="/journal/:slug" component={JournalArticle} />
          <Route path="/diamond-guide" component={DiamondGuide} />
          <Route path="/gifting" component={Gifting} />
          <Route path="/contact" component={Contact} />
          <Route path="/bespoke" component={Bespoke} />
          <Route path="/wishlist" component={Wishlist} />
          <Route path="/signup" component={Signup} />
          <Route path="/login" component={Login} />
          <Route path="/profile" component={Profile} />
          <Route path="/order-history" component={OrderHistory} />
          <Route path="/admin" component={AdminDashboard} />
          <Route path="/admin-login" component={AdminLogin} />
          <Route path="/delivery" component={DeliveryDashboard} />
          <Route path="/seller" component={SellerDashboard} />
          
          {/* Catch all */}
          <Route component={NotFound} />
        </Switch>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
            </TooltipProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
