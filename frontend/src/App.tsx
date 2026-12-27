import { useCallback, useEffect, useState } from 'react';
import { BrandStorySection } from './components/BrandStorySection';
import { BurgerScrollStage } from './components/BurgerScrollStage';
import { CustomCursor } from './components/CustomCursor';
import { FinalCtaSection } from './components/FinalCtaSection';
import { FoodShowcaseSection } from './components/FoodShowcaseSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MarqueeRibbon } from './components/MarqueeRibbon';
import { MenuSection } from './components/MenuSection';
import { MobileMenu } from './components/MobileMenu';
import { Navbar } from './components/Navbar';
import { OrderDrawer } from './components/OrderDrawer';
import type { CartItem, MenuItem } from './types/menu';

export default function App() {
  const [navTheme, setNavTheme] = useState<'dark' | 'light'>('dark');
  const [activeSection, setActiveSection] = useState<string>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [orderOpen, setOrderOpen] = useState<boolean>(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Adapt navbar contrast (light-on-dark vs dark-on-cream) & active pill as user scrolls
  useEffect(() => {
    const updateNavFromScroll = () => {
      const probeY = 54;
      const themedSections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-nav-theme]'),
      );
      for (let i = themedSections.length - 1; i >= 0; i -= 1) {
        const el = themedSections[i];
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          const t = el.dataset.navTheme;
          if (t === 'light' || t === 'dark') {
            setNavTheme(t);
          }
          break;
        }
      }

      const navSections = ['home', 'menu', 'story', 'contact'];
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 160) {
        setActiveSection('contact');
        return;
      }
      const activeProbe = window.innerHeight * 0.35;
      for (let i = navSections.length - 1; i >= 0; i -= 1) {
        const id = navSections[i];
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= activeProbe && rect.bottom >= activeProbe) {
          setActiveSection(id);
          return;
        }
      }
      if (window.scrollY < 400) {
        setActiveSection('home');
      }
    };

    updateNavFromScroll();
    window.addEventListener('scroll', updateNavFromScroll, { passive: true });
    window.addEventListener('resize', updateNavFromScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateNavFromScroll);
      window.removeEventListener('resize', updateNavFromScroll);
    };
  }, []);

  const handleAddToCart = useCallback((item: MenuItem) => {
    setCartItems((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.item.id === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((entry) =>
          entry.item.id === id
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((entry) => entry.item.id !== id));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const cartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div className="min-h-screen bg-[#0F120D] text-[#FBF7EE]">
      <a
        href="#menu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-[#7ED321] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#0F120D]"
      >
        Skip to menu
      </a>

      <CustomCursor />

      <Navbar
        theme={navTheme}
        activeSection={activeSection}
        cartCount={cartCount}
        onOpenOrder={() => setOrderOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <MobileMenu
        isOpen={mobileMenuOpen}
        activeSection={activeSection}
        onClose={() => setMobileMenuOpen(false)}
        onOpenOrder={() => setOrderOpen(true)}
      />

      <OrderDrawer
        isOpen={orderOpen}
        items={cartItems}
        onClose={() => setOrderOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <main>
        <HeroSection />
        <BurgerScrollStage onOpenOrder={() => setOrderOpen(true)} />
        <MarqueeRibbon />
        <MenuSection onAddToCart={handleAddToCart} />
        <BrandStorySection />
        <FoodShowcaseSection />
        <FinalCtaSection onOpenOrder={() => setOrderOpen(true)} />
      </main>

      <Footer />
    </div>
  );
}
