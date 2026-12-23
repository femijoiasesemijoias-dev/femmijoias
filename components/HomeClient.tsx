"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShoppingBag, 
  Heart, 
  Search, 
  Menu, 
  X, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Truck, 
  Gift,
  Mail,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
  User,
  Star,
  SlidersHorizontal,
  MapPin
} from "lucide-react";

// Componentes
import CartDrawer from "@/components/CartDrawer";
import WishlistModal from "@/components/WishlistModal";
import SearchOverlay from "@/components/SearchOverlay";
import CheckoutModal from "@/components/CheckoutModal";
import FAQSection from "@/components/FAQSection";
import InfoModals from "@/components/InfoModals";
import ContactModal from "@/components/ContactModal";
import QuickViewModal from "@/components/QuickViewModal";
import InstagramFeed from "@/components/InstagramFeed";
import FooterTrustBar from "@/components/FooterTrustBar";
import MediaVideo, { VideoBadge } from "@/components/MediaVideo";
import { getInstallmentInfo } from "@/lib/product-utils";

interface ProductImage {
  id: string;
  url: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface DBProduct {
  id: string;
  name: string;
  price: number;
  description: string;
  sku: string;
  stock: number;
  category: Category;
  images: ProductImage[];
  videoUrl?: string | null;
}

interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  videoUrl?: string | null;
  linkUrl: string | null;
  isActive: boolean;
}

// Sem produtos ou banners demo hardcoded — a vitrine exibe exclusivamente dados reais cadastrados no /admin.
const fallbackProducts: DBProduct[] = [];
const fallbackBanners: Banner[] = [];

export interface HomeClientProps {
  initialProducts?: DBProduct[];
  initialCategories?: Category[];
  initialBanners?: Banner[];
  initialSettings?: Record<string, string>;
}

function detectMaterialBadge(product: { name?: string; description?: string }): string | null {
  const text = `${product.name || ""} ${product.description || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (text.includes("prata 925") || text.includes("prata925")) return "Prata 925";
  if (text.includes("ouro 18k") || text.includes("banho ouro") || text.includes("dourad")) return "Ouro 18k";
  if (text.includes("rodio")) return "Ródio Nobre";
  return null;
}

export default function HomeClient({
  initialProducts = [],
  initialCategories = [],
  initialBanners = [],
  initialSettings,
}: HomeClientProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Banco de dados states (pré-hidratados via SSR para zero spinner e SEO perfeito)
  const [products, setProducts] = useState<DBProduct[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(() => {
    if (initialCategories.length > 0) return initialCategories;
    const map: Record<string, Category> = {};
    initialProducts.forEach((p) => {
      if (p.category) map[p.category.id] = p.category;
    });
    return Object.values(map);
  });
  const [loadingDB, setLoadingDB] = useState(false);

  // Banners Gerenciáveis
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [loadingBanners, setLoadingBanners] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Modais de Ação states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [infoModalType, setInfoModalType] = useState<"shipping" | "returns" | "warranty" | null>(null);
  
  // Quick View states
  const [selectedProduct, setSelectedProduct] = useState<DBProduct | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  // Checkout states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutShippingPrice, setCheckoutShippingPrice] = useState(0);
  const [checkoutShippingName, setCheckoutShippingName] = useState("Sem Envio");
  const [checkoutCouponCode, setCheckoutCouponCode] = useState("");
  const [checkoutDiscountAmount, setCheckoutDiscountAmount] = useState(0);

  // Carrinho de Compras real
  const [cartItems, setCartItems] = useState<any[]>([]);

  // Site Settings dinâmicas do banco
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({
    domain: "femmijoias.com.br",
    instagram: "@femmijoias.oficial",
    pix_key: "44761507000133",
    active_coupon: "BEMVINDA10",
    coupon_discount: "10",
    free_shipping_min: "350",
    contact_email: "femijoiasesemijoias@gmail.com",
    contact_phone: "6192295814",
    badge1_title: "Frete Segurado Express",
    badge1_desc: "Entrega rápida com seguro total para todo o Brasil",
    badge2_title: "Garantia FEMMI Premium",
    badge2_desc: "1 ano de garantia com certificado de autenticidade",
    badge3_title: "Embalagem Especial FEMMI",
    badge3_desc: "Suas peças enviadas em embalagem exclusiva pronta para presentear",
    footer_copyright: "© 2026 Femmijoias Premium. Todos os direitos reservados | femmijoias.com.br",
    ...(initialSettings || {}),
  });

  // Favoritos
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Filtros e ordenação da vitrine (CRO — Categoria + Material/Banho + Ocasião)
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("TODOS");
  const [selectedMaterialFilter, setSelectedMaterialFilter] = useState<string>("TODOS");
  const [selectedOccasionFilter, setSelectedOccasionFilter] = useState<string>("TODOS");
  const [sortBy, setSortBy] = useState<"recent" | "price_asc" | "price_desc">("recent");

  // Newsletter lead
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [newsletterMessage, setNewsletterMessage] = useState("");

  // Carrega produtos, banners e configurações públicas em background (sem travar com spinner quando já veio do SSR)
  const loadStorefrontData = async (silent = false) => {
    if (!silent) {
      setLoadingDB(true);
      setLoadingBanners(true);
    }
    try {
      const response = await fetch("/api/storefront");
      if (response.ok) {
        const data = await response.json();

        if (Array.isArray(data.products)) {
          setProducts(data.products);
        }

        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        } else if (Array.isArray(data.products)) {
          const uniqueCatsMap: Record<string, Category> = {};
          data.products.forEach((p: DBProduct) => {
            if (p.category) {
              uniqueCatsMap[p.category.id] = p.category;
            }
          });
          setCategories(Object.values(uniqueCatsMap));
        }

        if (Array.isArray(data.banners)) {
          setBanners(data.banners);
        }

        if (data.settings) {
          setSiteSettings((prev) => ({ ...prev, ...data.settings }));
        }
      }
    } catch (err) {
      console.warn("Erro ao atualizar vitrine:", err);
    } finally {
      setLoadingDB(false);
      setLoadingBanners(false);
    }
  };

  useEffect(() => {
    loadStorefrontData(true);

    const syncCartFromStorage = () => {
      const localCart = localStorage.getItem("femmi_cart");
      if (localCart) {
        try {
          setCartItems(JSON.parse(localCart));
        } catch (e) {
          console.error(e);
        }
      }
    };

    const handleCustomCartUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (Array.isArray(detail?.items)) {
        setCartItems(detail.items);
      } else {
        syncCartFromStorage();
      }
      if (detail?.openDrawer) {
        setIsCartOpen(true);
      }
    };

    syncCartFromStorage();
    window.addEventListener("femmi-cart-updated", handleCustomCartUpdate);
    window.addEventListener("storage", syncCartFromStorage);
    return () => {
      window.removeEventListener("femmi-cart-updated", handleCustomCartUpdate);
      window.removeEventListener("storage", syncCartFromStorage);
    };
  }, []);

  // Controla rotação automática dos Banners do Hero
  const activeBanners = banners;

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % activeBanners.length);
    }, 5000); // 5 segundos por slide
    return () => clearInterval(timer);
  }, [activeBanners]);

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % activeBanners.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  // Salva o carrinho no localStorage sempre que mudar
  const saveCart = (items: any[]) => {
    setCartItems(items);
    localStorage.setItem("femmi_cart", JSON.stringify(items));
  };

  // Funções de Carrinho
  const handleAddToCart = (productId: string, quantity: number = 1) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existingIndex = cartItems.findIndex(item => item.id === productId);
    let updatedCart = [...cartItems];

    if (existingIndex > -1) {
      if (updatedCart[existingIndex].quantity + quantity > product.stock) {
        alert(`Desculpe, limite de estoque atingido para esta peça (${product.stock} un. disponíveis).`);
        return;
      }
      updatedCart[existingIndex].quantity += quantity;
    } else {
      if (quantity > product.stock) {
        alert(`Desculpe, limite de estoque atingido para esta peça (${product.stock} un. disponíveis).`);
        return;
      }
      updatedCart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0]?.url || "/ring_gold.png",
        quantity: quantity
      });
    }

    saveCart(updatedCart);
    setIsCartOpen(true); // Abre gaveta lateral

    // Dispara evento proativo para o Chatbot
    const event = new CustomEvent("product-added-to-cart", {
      detail: { productName: product.name }
    });
    window.dispatchEvent(event);
  };

  const handleUpdateCartQuantity = (id: string, quantity: number) => {
    const product = products.find(p => p.id === id);
    const stockLimit = product ? product.stock : 10;

    if (quantity > stockLimit) {
      alert(`Quantidade selecionada excede o estoque disponível (${stockLimit} un. disponíveis).`);
      return;
    }

    const updated = cartItems.map(item => {
      if (item.id === id) {
        return { ...item, quantity };
      }
      return item;
    });
    saveCart(updated);
  };

  const handleRemoveCartItem = (id: string) => {
    const updated = cartItems.filter(item => item.id !== id);
    saveCart(updated);
  };

  // Funções de Favoritos
  const toggleWishlist = (id: string) => {
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter(item => item !== id));
    } else {
      setWishlist([...wishlist, id]);
    }
  };

  // Abre o checkout
  const handleOpenCheckout = (
    shippingPrice: number,
    selectedShippingName: string,
    couponCode: string,
    discountAmount: number
  ) => {
    setCheckoutShippingPrice(shippingPrice);
    setCheckoutShippingName(selectedShippingName);
    setCheckoutCouponCode(couponCode);
    setCheckoutDiscountAmount(discountAmount);
    
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleCheckoutSuccess = () => {
    saveCart([]);
    loadStorefrontData();
  };

  // Trata inscrição na Newsletter
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    setNewsletterStatus("loading");
    setNewsletterMessage("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: newsletterEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Não foi possível cadastrar seu e-mail.");
      }

      setNewsletterStatus("success");
      setNewsletterMessage("E-mail cadastrado com sucesso! Bem-vinda ao clube exclusivo FEMMI.");
      setNewsletterEmail("");
    } catch (err: any) {
      console.error(err);
      setNewsletterStatus("error");
      setNewsletterMessage(err.message || "Erro ao assinar a newsletter. Tente novamente.");
    }
  };

  // Abre a visualização rápida do produto
  const handleOpenQuickView = (product: DBProduct) => {
    setSelectedProduct(product);
    setIsQuickViewOpen(true);
  };

  // Filtra itens favoritados reais
  const wishlistItems = products
    .filter(p => wishlist.includes(p.id))
    .map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      image: p.images?.[0]?.url || "/ring_gold.png",
      description: p.description
    }));

  // Filtra produtos para busca
  const searchProducts = products.map(p => ({
    id: p.id,
    name: p.name,
    price: p.price,
    image: p.images?.[0]?.url || "/ring_gold.png",
    category: p.category?.name || "Geral"
  }));

  const cartTotalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Normaliza texto (sem acento e minúsculo) para comparar filtros de categoria
  const normalizeText = (str: string) =>
    str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const CATEGORY_ALIASES: Record<string, string[]> = {
    aneis: ["aneis", "anel"],
    colares: ["colares", "colar"],
    brincos: ["brincos", "brinco"],
    pulseiras: ["pulseiras", "pulseira"],
  };

  // Produtos filtrados por Categoria + Material/Banho e ordenados para a vitrine
  const displayedProducts = React.useMemo(() => {
    let base =
      selectedCategoryFilter === "TODOS"
        ? [...products]
        : products.filter((p) => {
            const target = normalizeText(selectedCategoryFilter);
            const aliases = CATEGORY_ALIASES[target] || [target];
            const catName = normalizeText(p.category?.name || "");
            const prodName = normalizeText(p.name || "");
            return aliases.some(
              (a) => catName === a || catName.includes(a) || prodName.includes(a)
            );
          });

    if (selectedMaterialFilter !== "TODOS") {
      const targetMat = normalizeText(selectedMaterialFilter);
      base = base.filter((p) => {
        const haystack = normalizeText(`${p.name} ${p.description} ${p.category?.name || ""}`);
        if (targetMat === "prata 925") return haystack.includes("prata 925") || haystack.includes("prata925");
        if (targetMat === "ouro 18k") return haystack.includes("ouro 18k") || haystack.includes("banho ouro") || haystack.includes("dourad");
        if (targetMat === "rodio") return haystack.includes("rodio");
        return haystack.includes(targetMat);
      });
    }

    if (selectedOccasionFilter !== "TODOS") {
      base = base.filter((p) => {
        const hay = normalizeText(`${p.name} ${p.description} ${p.category?.name || ""}`);
        if (selectedOccasionFilter === "ATE_150") return p.price <= 150;
        if (selectedOccasionFilter === "RELIGIOSOS") {
          return (
            hay.includes("religioso") ||
            hay.includes("nossa senhora") ||
            hay.includes("medalha") ||
            hay.includes("espirito santo") ||
            hay.includes("escapulario") ||
            hay.includes("cruz")
          );
        }
        if (selectedOccasionFilter === "DIA_A_DIA") {
          return (
            hay.includes("liso") ||
            hay.includes("argola") ||
            hay.includes("ponto de luz") ||
            hay.includes("delicad") ||
            hay.includes("fininho") ||
            hay.includes("ear hook") ||
            p.price <= 140
          );
        }
        if (selectedOccasionFilter === "ESPECIAIS") {
          return (
            hay.includes("conjunto") ||
            hay.includes("riviera") ||
            hay.includes("fusion") ||
            hay.includes("esmeralda") ||
            hay.includes("festa") ||
            p.price >= 180
          );
        }
        return true;
      });
    }

    if (sortBy === "price_asc") {
      base.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      base.sort((a, b) => b.price - a.price);
    }
    return base;
  }, [products, selectedCategoryFilter, selectedMaterialFilter, selectedOccasionFilter, sortBy]);

  const BASE_STYLE_CARDS = React.useMemo(
    () => [
      { label: "Anéis", fallbackImg: "/ring_gold.png", filter: "Anéis" },
      { label: "Colares", fallbackImg: "/necklace_emerald.png", filter: "Colares" },
      { label: "Brincos", fallbackImg: "/earrings_pearl.png", filter: "Brincos" },
      { label: "Pulseiras", fallbackImg: "/bracelet_minimal.png", filter: "Pulseiras" },
    ],
    []
  );

  // Retorna produtos em estoque com foto real pertencentes a uma categoria
  const getInStockImagesForCategory = React.useCallback(
    (categoryFilter: string): string[] => {
      const target = normalizeText(categoryFilter);
      const aliases = CATEGORY_ALIASES[target] || [target];
      return products
        .filter((p) => {
          if (p.stock <= 0 || !p.images?.[0]?.url) return false;
          const catName = normalizeText(p.category?.name || "");
          const prodName = normalizeText(p.name || "");
          return aliases.some((a) => catName === a || catName.includes(a) || prodName.includes(a));
        })
        .map((p) => p.images[0].url);
    },
    [products]
  );

  // Estado de imagens aleatórias sorteadas no carregamento (sem erro de hidratação SSR)
  const [randomStyleImages, setRandomStyleImages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (products.length === 0) return;
    const picked: Record<string, string> = {};
    for (const card of BASE_STYLE_CARDS) {
      const pool = getInStockImagesForCategory(card.filter);
      if (pool.length > 0) {
        picked[card.filter] = pool[Math.floor(Math.random() * pool.length)];
      }
    }
    setRandomStyleImages(picked);
  }, [products.length, BASE_STYLE_CARDS, getInStockImagesForCategory]);

  const STYLE_CARDS = BASE_STYLE_CARDS.map((card) => {
    const pool = getInStockImagesForCategory(card.filter);
    return {
      label: card.label,
      filter: card.filter,
      img: randomStyleImages[card.filter] || pool[0] || card.fallbackImg,
    };
  });

  return (
    <div className="min-h-screen bg-[#fbf8f3] text-[#1f1b18] selection:bg-brand-gold/30 dark:bg-[#0f0e0d] dark:text-stone-300">
      {/* Barra de Benefícios (Announcement Bar — tom editorial limpo) */}
      <div className="bg-[#161412] text-stone-200 text-[11px] py-2 px-4 text-center tracking-wide border-b border-brand-gold/20">
        <span>
          Frete Grátis acima de{" "}
          <strong className="text-brand-gold">
            R$ {Number(siteSettings.free_shipping_min || 350).toLocaleString("pt-BR")}
          </strong>{" "}
          • <strong className="text-emerald-400">5% OFF no PIX</strong> • Até 3x sem juros no cartão
        </span>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-stone-200/70 bg-[#fbf8f3]/90 backdrop-blur-md dark:border-stone-800/60 dark:bg-[#0f0e0d]/90">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          
          {/* Menu Mobile Button */}
          <button 
            className="p-2 text-stone-700 hover:text-stone-950 md:hidden dark:text-stone-300 dark:hover:text-white"
            onClick={() => setMobileMenuOpen(true)}
            id="mobile-menu-btn"
            aria-label="Abrir menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Logo */}
          <div className="flex flex-1 justify-center md:justify-start">
            <Link href="/" className="font-serif text-2xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white">
              FEMMI
            </Link>
          </div>

          {/* Navigation Links Desktop */}
          <nav className="hidden md:flex md:items-center md:space-x-7">
            <a href="#destaques" className="text-xs font-semibold uppercase tracking-widest text-stone-700 transition-colors hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold">Coleções</a>
            <Link href="/compre-o-look" className="text-xs font-semibold uppercase tracking-widest text-stone-700 transition-colors hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold">Compre o Look</Link>
            <a href="#monte-seu-mix" className="text-xs font-semibold uppercase tracking-widest text-stone-700 transition-colors hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold">Monte seu Mix</a>
            <a href="#atelie" className="text-xs font-semibold uppercase tracking-widest text-stone-700 transition-colors hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold">O Ateliê</a>
            <Link href="/rastrear-pedido" className="text-xs font-semibold uppercase tracking-widest text-stone-700 transition-colors hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold">Rastrear</Link>
          </nav>

          {/* Icons Action */}
          <div className="flex flex-1 items-center justify-end space-x-2 sm:space-x-3">
            <button 
              className="p-2 text-stone-700 hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold cursor-pointer transition-colors" 
              id="search-btn"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Buscar peças"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              href="/minha-conta"
              className="p-2 text-stone-700 hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold transition-colors inline-flex items-center gap-1.5"
              title="Minha Conta e Pedidos"
              aria-label="Minha Conta"
            >
              <User className="h-5 w-5" />
              <span className="hidden xl:inline text-xs font-medium">Minha Conta</span>
            </Link>
            <button 
              className="relative p-2 text-stone-700 hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold cursor-pointer transition-colors" 
              id="wishlist-btn"
              onClick={() => setIsWishlistOpen(true)}
              aria-label="Lista de desejos"
            >
              <Heart className={`h-5 w-5 ${wishlist.length > 0 ? "fill-red-500 text-red-500" : ""}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button 
              className="relative p-2 text-stone-700 hover:text-brand-gold dark:text-stone-300 dark:hover:text-brand-gold cursor-pointer transition-colors" 
              id="cart-btn"
              onClick={() => setIsCartOpen(true)}
              aria-label="Sacola de compras"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartTotalCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-gold text-[10px] font-bold text-white">
                  {cartTotalCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" id="mobile-menu-drawer">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-full max-w-xs flex-col bg-[#fbf8f3] py-4 pb-12 shadow-xl dark:bg-stone-900">
            <div className="flex items-center justify-between px-4 pb-4 border-b border-stone-200 dark:border-stone-800">
              <span className="font-serif text-xl font-bold tracking-[0.25em] text-stone-900 dark:text-white">FEMMI</span>
              <button className="p-2 text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-white" onClick={() => setMobileMenuOpen(false)}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="mt-4 flex flex-col space-y-4 px-5">
              <a href="#destaques" className="text-sm font-semibold uppercase tracking-wider text-stone-800 hover:text-brand-gold dark:text-stone-200" onClick={() => setMobileMenuOpen(false)}>Coleções</a>
              <Link href="/compre-o-look" className="text-sm font-semibold uppercase tracking-wider text-stone-800 hover:text-brand-gold dark:text-stone-200" onClick={() => setMobileMenuOpen(false)}>Compre o Look</Link>
              <a href="#monte-seu-mix" className="text-sm font-semibold uppercase tracking-wider text-stone-800 hover:text-brand-gold dark:text-stone-200" onClick={() => setMobileMenuOpen(false)}>Monte seu Mix &amp; Presentes</a>
              <a href="#atelie" className="text-sm font-semibold uppercase tracking-wider text-stone-800 hover:text-brand-gold dark:text-stone-200" onClick={() => setMobileMenuOpen(false)}>O Ateliê FEMMI</a>
              <Link href="/minha-conta" className="text-sm font-semibold uppercase tracking-wider text-brand-gold" onClick={() => setMobileMenuOpen(false)}>Minha Conta &amp; Pedidos</Link>
              <Link href="/rastrear-pedido" className="text-sm font-semibold uppercase tracking-wider text-stone-800 hover:text-brand-gold dark:text-stone-200" onClick={() => setMobileMenuOpen(false)}>Rastrear Pedido</Link>
            </nav>
          </div>
        </div>
      )}

      {/* Hero Section: Banner Hero Animado Rotativo (ou Boas-vindas Editorial se ainda não houver banners) */}
      {activeBanners.length === 0 && !loadingBanners && (
        <section className="bg-[#f4ede3]/60 dark:bg-stone-950 py-14 md:py-20 border-b border-stone-200/60 dark:border-stone-900">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <h1 className="font-serif text-3xl sm:text-5xl font-light text-stone-950 dark:text-white leading-tight">
              Brilhe com leveza e <span className="font-semibold italic text-brand-gold">FEMMInilidade</span>
            </h1>
            <p className="mt-5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl mx-auto leading-relaxed">
              Semijoias hipoalergênicas com 1 ano de garantia e joias em Prata 925 legítima, enviadas de Brasília para todo o Brasil com 5% OFF no PIX.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="#destaques"
                className="inline-flex h-12 items-center justify-center rounded-sm bg-stone-950 px-8 text-xs font-bold tracking-wider uppercase text-white hover:bg-brand-gold transition-colors"
              >
                Ver Coleção
              </a>
              <Link
                href="/compre-o-look"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-stone-300 dark:border-stone-700 px-7 text-xs font-semibold tracking-wider uppercase text-stone-800 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors"
              >
                Compre o Look
              </Link>
            </div>
          </div>
        </section>
      )}

      {activeBanners.length > 0 && (
        <section className="relative overflow-hidden bg-[#fbf8f3] py-10 md:py-14 lg:py-16 border-b border-stone-200/50 dark:bg-stone-950 dark:border-stone-900">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 lg:items-center w-full"
              >
                {/* Texto do Slide */}
                <div className="lg:col-span-5 flex flex-col justify-center text-center lg:text-left">
                  <motion.h1
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="font-serif text-3xl font-light leading-[1.15] tracking-tight text-stone-950 sm:text-4xl lg:text-[2.75rem] dark:text-white"
                  >
                    {activeBanners[currentSlide].title.split(" ").map((word, idx) => {
                      const words = activeBanners[currentSlide].title.split(" ");
                      const isLast = idx === words.length - 1;
                      const isSecondLast = idx === words.length - 2;
                      if (isLast || isSecondLast) {
                        return (
                          <span key={idx} className="font-semibold italic text-brand-gold">
                            {" "}
                            {word}
                          </span>
                        );
                      }
                      return <span key={idx}> {word}</span>;
                    })}
                  </motion.h1>
                  {activeBanners[currentSlide].subtitle && (
                    <motion.p
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 }}
                      className="mt-5 max-w-md mx-auto lg:mx-0 text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-400"
                    >
                      {activeBanners[currentSlide].subtitle}
                    </motion.p>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className="mt-7 flex flex-col sm:flex-row justify-center lg:justify-start gap-3"
                  >
                    <a
                      href={activeBanners[currentSlide].linkUrl || "#destaques"}
                      className="inline-flex h-11 items-center justify-center rounded-sm bg-stone-950 px-7 text-[11px] font-bold tracking-widest uppercase text-white transition-all hover:bg-brand-gold shadow-sm hover:shadow-md dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
                    >
                      Adquirir Peça Exclusiva
                    </a>
                  </motion.div>
                </div>

                {/* Mídia do Slide (Vídeo ou Imagem) — Enquadramento harmonioso acima da dobra */}
                <div className="lg:col-span-7 relative mx-auto w-full max-w-xl lg:max-w-2xl">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="aspect-[16/10] w-full max-h-[430px] overflow-hidden rounded-2xl bg-stone-200 shadow-lg relative border border-stone-200/70 dark:border-stone-800/60"
                  >
                    {activeBanners[currentSlide].videoUrl ? (
                      <MediaVideo
                        url={activeBanners[currentSlide].videoUrl!}
                        poster={activeBanners[currentSlide].imageUrl || undefined}
                        mode="banner"
                        title={activeBanners[currentSlide].title}
                      />
                    ) : (
                      <>
                        <Image
                          src={activeBanners[currentSlide].imageUrl}
                          alt={activeBanners[currentSlide].title}
                          fill
                          className="object-cover object-center"
                          priority
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent" />
                      </>
                    )}
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>

          {/* Seta Esquerda */}
          {activeBanners.length > 1 && (
            <>
              <button 
                onClick={handlePrevSlide}
                className="absolute left-1 bottom-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 p-2.5 rounded-full bg-white/90 border border-stone-200 text-stone-750 dark:bg-stone-900/90 dark:border-stone-800 dark:text-stone-300 shadow hover:bg-white hover:text-brand-gold transition-colors z-10 cursor-pointer"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              {/* Seta Direita */}
              <button 
                onClick={handleNextSlide}
                className="absolute right-1 bottom-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 p-2.5 rounded-full bg-white/90 border border-stone-200 text-stone-750 dark:bg-stone-900/90 dark:border-stone-800 dark:text-stone-300 shadow hover:bg-white hover:text-brand-gold transition-colors z-10 cursor-pointer"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </>
            )}
          </div>
        </section>
      )}

      {/* Trust Badges */}
      <section className="bg-stone-100 py-10 dark:bg-stone-900/40 border-y border-stone-200/40 dark:border-stone-800/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            <div className="flex flex-col items-center">
              <div className="rounded-full bg-brand-gold/10 p-3 text-brand-gold mb-3">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold tracking-wide text-stone-900 dark:text-white uppercase">{siteSettings.badge1_title}</h3>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{siteSettings.badge1_desc}</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="rounded-full bg-brand-gold/10 p-3 text-brand-gold mb-3">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold tracking-wide text-stone-900 dark:text-white uppercase">{siteSettings.badge2_title}</h3>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{siteSettings.badge2_desc}</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="rounded-full bg-brand-gold/10 p-3 text-brand-gold mb-3">
                <Gift className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold tracking-wide text-stone-900 dark:text-white uppercase">{siteSettings.badge3_title}</h3>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{siteSettings.badge3_desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Explore por Estilo (Grade Visual de Categorias) */}
      <section className="py-14 bg-[#f4ede3]/50 dark:bg-stone-900/20 border-b border-stone-200/50 dark:border-stone-800/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <span className="text-xs font-semibold tracking-widest uppercase text-brand-gold block">
                Curadoria FEMMI
              </span>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-light text-stone-950 dark:text-white">
                Explore por <span className="italic font-semibold text-brand-gold">Estilo</span>
              </h2>
            </div>
            <Link
              href="/compre-o-look"
              className="text-xs font-semibold text-brand-gold hover:underline inline-flex items-center gap-1"
            >
              Ver vitrine Compre o Look <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {STYLE_CARDS.map((card) => (
              <a
                key={card.label}
                href="#destaques"
                onClick={() => setSelectedCategoryFilter(card.filter)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-stone-200 dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 shadow-xs"
              >
                <Image
                  src={card.img}
                  alt={card.label}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                  <span className="font-serif text-lg sm:text-xl font-medium tracking-wide">
                    {card.label}
                  </span>
                  <span className="h-7 w-7 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-brand-gold transition-colors">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products (Catálogo Ativo do Banco) */}
      <section id="destaques" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs font-semibold tracking-widest uppercase text-brand-gold mb-2 block">
              {products.length <= 4 ? "Curadoria Inaugural" : "Seleção Especial"}
            </span>
            <h2 className="font-serif text-3xl font-light text-stone-950 sm:text-4xl dark:text-white">
              {products.length <= 4 ? (
                <>
                  Coleção Inaugural <span className="font-semibold italic text-brand-gold">FEMMI</span>
                </>
              ) : (
                <>
                  Destaques da <span className="font-semibold italic text-brand-gold">FEMMI</span>
                </>
              )}
            </h2>
            <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
              {products.length <= 4
                ? "Uma seleção especial de peças escolhidas para marcar o início da nossa curadoria, com acabamento impecável e certificado de garantia."
                : "Explore o requinte em cada detalhe de nossas peças mais desejadas. Projetadas para durabilidade e brilho singular."}
            </p>
          </div>

          {/* Barra de Filtros (Categoria + Material/Banho) e Ordenação */}
          <div className="mb-8 space-y-3 border-y border-stone-200/70 dark:border-stone-800 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryFilter("TODOS");
                    setSelectedMaterialFilter("TODOS");
                    setSelectedOccasionFilter("TODOS");
                  }}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategoryFilter === "TODOS" &&
                    selectedMaterialFilter === "TODOS" &&
                    selectedOccasionFilter === "TODOS"
                      ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                      : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:border-brand-gold"
                  }`}
                >
                  Todas as Peças ({products.length})
                </button>
                {["Anéis", "Colares", "Brincos", "Pulseiras"].map((catLabel) => (
                  <button
                    key={catLabel}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(catLabel)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedCategoryFilter === catLabel
                        ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                        : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:border-brand-gold"
                    }`}
                  >
                    {catLabel}
                  </button>
                ))}
                {categories
                  .filter((c) => !["anéis", "colares", "brincos", "pulseiras"].includes(c.name.toLowerCase()))
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat.name)}
                      className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedCategoryFilter === cat.name
                          ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                          : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:border-brand-gold"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <SlidersHorizontal className="h-3.5 w-3.5 text-brand-gold" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Ordenar peças"
                  className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 focus:border-brand-gold focus:outline-none"
                >
                  <option value="recent">Mais Recentes</option>
                  <option value="price_asc">Menor Preço</option>
                  <option value="price_desc">Maior Preço</option>
                </select>
              </div>
            </div>

            {/* Linha 2: Material e Acabamento (separado das características técnicas) */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200/50 dark:border-stone-800/60">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-400 mr-1">
                Material e acabamento:
              </span>
              {[
                { label: "Todos", value: "TODOS" },
                { label: "Prata 925", value: "Prata 925" },
                { label: "Banho Ouro 18k", value: "Ouro 18k" },
                { label: "Ródio Nobre", value: "Ródio" },
              ].map((mat) => (
                <button
                  key={mat.value}
                  type="button"
                  onClick={() => setSelectedMaterialFilter(mat.value)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    selectedMaterialFilter === mat.value
                      ? "bg-brand-gold/15 text-stone-950 border border-brand-gold/60 dark:text-white"
                      : "bg-transparent border border-stone-200/80 dark:border-stone-800 text-stone-500 hover:border-brand-gold/50 hover:text-stone-900"
                  }`}
                >
                  {mat.label}
                </button>
              ))}
            </div>

            {/* Linha 3: Curadoria por Ocasião + Selo de Características */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/40 dark:border-stone-800/40">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-400 mr-1">
                  Ocasião:
                </span>
                {[
                  { label: "Todas", value: "TODOS" },
                  { label: "Presentes até R$ 150", value: "ATE_150" },
                  { label: "Presentes Religiosos", value: "RELIGIOSOS" },
                  { label: "Para o Dia a Dia", value: "DIA_A_DIA" },
                  { label: "Ocasiões Especiais", value: "ESPECIAIS" },
                ].map((occ) => (
                  <button
                    key={occ.value}
                    type="button"
                    onClick={() => setSelectedOccasionFilter(occ.value)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedOccasionFilter === occ.value
                        ? "bg-stone-900 text-white dark:bg-brand-gold dark:text-stone-950"
                        : "bg-white/70 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-brand-gold/50"
                    }`}
                  >
                    {occ.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setInfoModalType("warranty")}
                className="text-[11px] font-medium text-brand-gold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Livre de níquel • Garantia 1 ano
              </button>
            </div>
          </div>

          {loadingDB ? (
            <div className="flex flex-col items-center justify-center py-20 text-stone-400 space-y-2">
              <Loader2 className="h-8 w-8 text-brand-gold animate-spin" />
              <span className="text-xs font-medium">Carregando acervo de luxo...</span>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-xl border border-dashed border-stone-300 dark:border-stone-800 bg-white/70 dark:bg-stone-900/30 space-y-3">
              <Sparkles className="h-7 w-7 text-brand-gold mx-auto" />
              <p className="font-serif text-lg text-stone-800 dark:text-stone-200">
                {products.length === 0
                  ? "Nossa nova coleção está chegando em breve"
                  : "Nenhuma peça encontrada nesse filtro"}
              </p>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                {products.length === 0
                  ? "Estamos preparando a curadoria oficial de Prata 925 e Banho Ouro 18k. Fale com nossa consultora no WhatsApp para atendimento antecipado!"
                  : "Tente selecionar outra categoria para explorar nosso acervo."}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter("TODOS")}
                  className="mt-2 text-xs font-semibold text-brand-gold hover:underline cursor-pointer"
                >
                  Ver todas as peças
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {displayedProducts.map((product, idx) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  viewport={{ once: true }}
                  className="group relative flex flex-col bg-white/85 rounded-xl overflow-hidden border border-stone-200/60 hover:border-brand-gold/40 shadow-[0_2px_12px_-4px_rgba(31,27,24,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(31,27,24,0.12)] transition-all duration-300 dark:bg-stone-900/40 dark:border-stone-800/60"
                >
                  {/* Product Image Wrapper */}
                  <div className="aspect-[4/5] w-full bg-[#f4efe7] overflow-hidden relative">
                    <Link
                      href={`/produto/${encodeURIComponent(product.sku || product.id)}`}
                      className="block relative w-full h-full"
                    >
                      <Image
                        src={product.images?.[0]?.url || "/ring_gold.png"}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                      />
                    </Link>
                    {product.videoUrl && (
                      <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
                        <VideoBadge />
                      </div>
                    )}

                    {/* Botão discreto Quick View no hover */}
                    <button
                      type="button"
                      onClick={() => handleOpenQuickView(product)}
                      className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 bg-white/92 backdrop-blur-sm text-stone-900 font-semibold px-3.5 py-1.5 text-[11px] rounded-full inline-flex items-center gap-1.5 shadow-sm opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-250 hover:bg-stone-950 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="h-3 w-3" /> Ver detalhes
                    </button>

                    {/* Floating Wishlist Button */}
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Favoritar peça"
                      className="absolute top-2.5 right-2.5 p-1.5 bg-white/85 dark:bg-stone-900/80 backdrop-blur-sm rounded-full shadow-xs hover:bg-white text-stone-500 hover:text-red-500 transition-colors z-20 cursor-pointer"
                    >
                      <Heart className={`h-4 w-4 ${wishlist.includes(product.id) ? "fill-red-500 text-red-500" : ""}`} />
                    </button>

                    {/* Stock Alert Badge (linguagem de boutique de luxo) */}
                    {product.stock <= 0 && (
                      <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-red-600 text-white font-semibold text-[9px] uppercase tracking-wider rounded-full z-20">
                        Esgotado
                      </span>
                    )}
                    {product.stock === 1 && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-stone-950/80 text-white font-medium text-[9px] uppercase tracking-wider rounded-full z-20 backdrop-blur-xs">
                        Peça única
                      </span>
                    )}
                    {product.stock === 2 && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-stone-900/70 text-white font-medium text-[9px] uppercase tracking-wider rounded-full z-20 backdrop-blur-xs">
                        Curadoria limitada
                      </span>
                    )}
                  </div>

                  {/* Info limpa, proporcional e acolhedora */}
                  <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span className="text-[9px] font-semibold tracking-[0.16em] text-brand-gold uppercase">
                        {product.category?.name || "Joias"}
                      </span>
                      {detectMaterialBadge(product) && (
                        <span className="rounded-full bg-[#f4ede3] dark:bg-stone-800 px-2 py-0.5 text-[9px] font-medium text-stone-700 dark:text-stone-300">
                          {detectMaterialBadge(product)}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/produto/${encodeURIComponent(product.sku || product.id)}`}
                      className="mt-1 font-serif text-[13px] sm:text-sm font-medium leading-snug text-stone-900 dark:text-white hover:text-brand-gold transition-colors line-clamp-2 min-h-[2.3rem]"
                    >
                      {product.name}
                    </Link>

                    <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-stone-800/70">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-[15px] font-semibold text-stone-950 dark:text-white">
                          R$ {(product.price * 0.95).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                          no PIX
                        </span>
                      </div>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        ou {getInstallmentInfo(product.price).label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(product.id, 1)}
                      disabled={product.stock <= 0}
                      className="mt-3 w-full inline-flex h-9 items-center justify-center rounded-lg border border-stone-900/15 bg-[#faf7f2] text-[11px] font-semibold tracking-wider uppercase text-stone-900 transition-all hover:bg-stone-950 hover:text-white hover:border-stone-950 dark:bg-stone-800 dark:text-stone-100 dark:border-stone-700 dark:hover:bg-brand-gold dark:hover:text-stone-950 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {product.stock <= 0 ? "Indisponível" : "Adicionar à sacola"}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>



      {/* Seção Exclusiva: Monte seu Mix Self-Service + Consultoria VIP */}
      <section id="monte-seu-mix" className="py-16 bg-[#161412] text-white border-y border-stone-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8 rounded-2xl border border-brand-gold/30 bg-gradient-to-r from-stone-900 via-stone-950 to-stone-900 p-8 sm:p-10">
            <div className="max-w-2xl text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-gold mb-3">
                <Sparkles className="h-3.5 w-3.5" /> Desconto Progressivo Automático na Sacola
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-light tracking-tight">
                Monte seu <span className="font-semibold italic text-brand-gold">Mix Perfeito</span> &amp; Presentes
              </h2>
              <p className="mt-4 text-xs sm:text-sm leading-relaxed text-stone-300">
                Combine colares, brincos e anéis diretamente na loja e ganhe desconto automático no carrinho: <strong>2 peças = 5% OFF</strong>, <strong>3+ peças = 10% OFF progressivo</strong> + <strong>5% OFF no PIX</strong>.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-brand-gold/30 bg-white/5 px-3.5 py-1.5 text-[11px] text-stone-200">
                {cartTotalCount === 0 ? (
                  <span>Sua sacola está vazia — adicione 2 peças para liberar <strong>5% OFF</strong>!</span>
                ) : cartTotalCount === 1 ? (
                  <span>Você tem <strong>1 peça</strong> na sacola — adicione +1 para ganhar <strong>5% OFF</strong>!</span>
                ) : cartTotalCount === 2 ? (
                  <span className="text-emerald-300">🎉 <strong>5% OFF ativo!</strong> Adicione +1 peça para subir para <strong>10% OFF</strong>.</span>
                ) : (
                  <span className="text-emerald-300">✨ <strong>10% OFF Progressivo + 5% PIX</strong> desbloqueados na sua sacola!</span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <a
                href="#destaques"
                onClick={() => {
                  setSelectedCategoryFilter("TODOS");
                  setSelectedMaterialFilter("TODOS");
                }}
                className="inline-flex h-12 items-center justify-center rounded-sm bg-brand-gold px-7 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-white transition-colors"
              >
                {cartTotalCount >= 2 ? "Ver Mais Peças" : "Montar Meu Mix Agora"}
              </a>
              <a
                href={`https://wa.me/${((siteSettings.contact_phone || "6192295814").replace(/\D/g, "").startsWith("55") ? (siteSettings.contact_phone || "6192295814").replace(/\D/g, "") : "55" + (siteSettings.contact_phone || "6192295814").replace(/\D/g, ""))}?text=${encodeURIComponent("Olá! Gostaria de ajuda para montar um mix ou escolher um presente na FEMMI Joias.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-stone-700 px-6 text-xs font-semibold uppercase tracking-wider text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors"
              >
                Ajuda no WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* O Ateliê FEMMI (Storytelling Acolhedor) + Prova Social */}
      <section id="atelie" className="py-20 bg-[#f4ede3]/60 dark:bg-stone-900/20 border-b border-stone-200/50 dark:border-stone-800/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-gold mb-3">
                <MapPin className="h-3.5 w-3.5" /> De Brasília para Todo o Brasil
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-light text-stone-950 dark:text-white leading-tight">
                Brilhe com leveza e <span className="italic font-semibold text-brand-gold">FEMMInilidade</span>
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Cada peça FEMMI é escolhida pensando na mulher real — que busca elegância atemporal sem abrir mão do conforto. Trabalhamos com <strong>Prata 925 legítima</strong> e semijoias com <strong>banho de 5 a 10 milésimos em Ouro 18k ou Ródio Nobre, 100% livres de níquel</strong>.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Todas as peças acompanham <strong>Certificado de Garantia de 1 ano</strong> e embalagem especial pronta para presentear.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setInfoModalType("warranty")}
                  className="inline-flex h-11 items-center justify-center rounded-sm bg-stone-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white transition-colors cursor-pointer"
                >
                  Garantia Técnica &amp; Banho
                </button>
                <Link
                  href="/minha-conta"
                  className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 dark:border-stone-700 px-6 text-xs font-semibold uppercase tracking-wider text-stone-800 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors"
                >
                  Criar Minha Conta
                </Link>
              </div>
            </div>

            {/* Depoimentos de Clientes (Prova Social na Home com peça vinculada) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  name: "Camila F.",
                  city: "Brasília, DF",
                  item: "Comprou Colar Prata 925",
                  text: "A embalagem perfumada e o brilho pessoalmente superaram tudo! Uso o colar todos os dias e continua impecável.",
                },
                {
                  name: "Juliana M.",
                  city: "São Paulo, SP",
                  item: "Comprou Brincos Banho Ouro 18k",
                  text: "Tenho pele super sensível e zero alergia! Atendimento atencioso no WhatsApp e chegou antes do prazo.",
                },
                {
                  name: "Beatriz S.",
                  city: "Belo Horizonte, MG",
                  item: "Comprou Mix de Anéis & Brincos",
                  text: "Comprei um mix de anéis e brincos para um casamento e todo mundo perguntou de qual joalheria era. Apaixonada!",
                },
              ].map((dep) => (
                <div
                  key={dep.name}
                  className="rounded-xl bg-white dark:bg-stone-900/70 border border-stone-200/70 dark:border-stone-800 p-5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-brand-gold mb-2.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />
                      ))}
                    </div>
                    <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                      &ldquo;{dep.text}&rdquo;
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
                    <strong className="block text-xs text-stone-950 dark:text-white">{dep.name}</strong>
                    <span className="text-[10px] text-brand-gold font-medium block">{dep.item}</span>
                    <span className="text-[10px] text-stone-400">{dep.city} • Compra verificada</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Instagram Feed — posts reais via Graph API */}
      <InstagramFeed instagramHandle={siteSettings.instagram} />

      {/* Accordion FAQ Section */}
      <FAQSection />

      {/* Footer */}
      <footer className="bg-stone-100 text-stone-600 dark:bg-stone-950 dark:text-stone-400 border-t border-stone-200/50 dark:border-stone-800/50 pt-16 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            
            {/* Logo, Identidade FEMMI e Dados Fiscais */}
            <div>
              <span className="font-serif text-2xl font-semibold tracking-[0.2em] text-stone-950 dark:text-white block mb-3">
                FEMMI JOIAS
              </span>
              <p className="text-xs leading-relaxed text-stone-500">
                Joias autorais em Prata 925 legítima e semijoias hipoalergênicas em banho de Ouro 18k e Ródio Nobre, criadas para eternizar seus melhores momentos.
              </p>
              <p className="mt-3 text-[11px] text-stone-500 font-medium">
                CNPJ: 44.761.507/0001-33 • Brasília, DF
              </p>
            </div>

            {/* Categorias Dinâmicas (4 base + todas as categorias cadastradas no CRUD) */}
            <div>
              <h4 className="text-xs font-bold text-stone-950 dark:text-white uppercase tracking-wider mb-4">Categorias</h4>
              <ul className="space-y-2 text-xs">
                {Array.from(
                  new Set([
                    "Anéis",
                    "Colares",
                    "Brincos",
                    "Pulseiras",
                    ...categories.map((c) => c.name),
                  ])
                ).map((catName) => (
                  <li key={catName}>
                    <a
                      href="#destaques"
                      onClick={() => setSelectedCategoryFilter(catName)}
                      className="hover:text-brand-gold block py-0.5"
                    >
                      {catName}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Atendimento / Links Modais */}
            <div>
              <h4 className="text-xs font-bold text-stone-950 dark:text-white uppercase tracking-wider mb-4">Atendimento</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setIsContactOpen(true)}
                    className="hover:text-brand-gold cursor-pointer bg-transparent border-none p-0 text-left"
                  >
                    Fale Conosco
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModalType("warranty")}
                    className="hover:text-brand-gold cursor-pointer bg-transparent border-none p-0 text-left"
                  >
                    Garantia &amp; Cuidados
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModalType("shipping")}
                    className="hover:text-brand-gold cursor-pointer bg-transparent border-none p-0 text-left"
                  >
                    Políticas de Envio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModalType("returns")}
                    className="hover:text-brand-gold cursor-pointer bg-transparent border-none p-0 text-left"
                  >
                    Trocas e Devoluções
                  </button>
                </li>
                <li>
                  <a href="#faq" className="hover:text-brand-gold block">
                    Perguntas Frequentes
                  </a>
                </li>
              </ul>
            </div>

            {/* Newsletter real */}
            <div>
              <h4 className="text-xs font-bold text-stone-950 dark:text-white uppercase tracking-wider mb-4">Newsletter</h4>
              <p className="text-xs text-stone-500 mb-3">Receba nossas coleções e ofertas exclusivas em primeira mão.</p>
              
              <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                <div className="flex">
                  <input 
                    type="email" 
                    required
                    placeholder="Seu e-mail" 
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    className="flex-1 bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-850 px-3 py-2 text-xs rounded-l-sm focus:outline-none focus:border-brand-gold dark:text-white"
                  />
                  <button 
                    type="submit"
                    disabled={newsletterStatus === "loading"}
                    className="bg-stone-950 text-white dark:bg-stone-200 dark:text-stone-950 px-4 text-xs font-bold rounded-r-sm hover:bg-brand-gold dark:hover:bg-brand-gold dark:hover:text-white flex items-center justify-center disabled:opacity-50"
                  >
                    {newsletterStatus === "loading" ? "..." : "OK"}
                  </button>
                </div>
                
                {newsletterMessage && (
                  <span className={`text-[10px] block leading-tight ${
                    newsletterStatus === "success" ? "text-emerald-500 font-medium" : "text-red-500"
                  }`}>
                    {newsletterMessage}
                  </span>
                )}
              </form>
            </div>
          </div>

          {/* Selos de Pagamento, Segurança Verificada e Canais Oficiais */}
          <FooterTrustBar
            instagramHandle={siteSettings.instagram}
            contactPhone={siteSettings.contact_phone}
            domain={siteSettings.domain}
          />

          <div className="border-t border-stone-200/50 dark:border-stone-800/50 pt-8 flex flex-col items-center justify-center text-center gap-2 text-[11px] text-stone-500">
            <span>
              {siteSettings.footer_copyright.includes(siteSettings.domain) ? (
                siteSettings.footer_copyright
              ) : (
                <>
                  {siteSettings.footer_copyright} |{" "}
                  <a
                    href={`https://${siteSettings.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-brand-gold"
                  >
                    {siteSettings.domain}
                  </a>
                </>
              )}
            </span>
            <div className="flex items-center justify-center gap-4 text-[11px]">
              <button
                onClick={() => setInfoModalType("returns")}
                className="hover:text-brand-gold bg-transparent border-none p-0 cursor-pointer"
              >
                Termos de Uso
              </button>
              <span className="text-stone-300 dark:text-stone-700">•</span>
              <button
                onClick={() => setInfoModalType("returns")}
                className="hover:text-brand-gold bg-transparent border-none p-0 cursor-pointer"
              >
                Políticas de Privacidade
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Gaveta de Carrinho */}
      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleOpenCheckout}
        freeShippingMin={Number(siteSettings.free_shipping_min) || 350}
        crossSellProducts={products
          .filter((p) => p.stock > 0)
          .slice(0, 6)
          .map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            image: p.images?.[0]?.url || "/ring_gold.png",
            sku: p.sku,
          }))}
        onQuickAdd={(p) => handleAddToCart(p.id, 1)}
      />

      {/* Modal de Favoritos */}
      <WishlistModal 
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        items={wishlistItems}
        onRemove={toggleWishlist}
        onAddToCart={(id) => handleAddToCart(id, 1)}
      />

      {/* Overlay de Busca */}
      <SearchOverlay 
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={searchProducts}
        onSelectProduct={(id) => {
          handleAddToCart(id, 1);
        }}
      />

      {/* Modal de Checkout Transparente */}
      <CheckoutModal 
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cartItems}
        shippingPrice={checkoutShippingPrice}
        shippingName={checkoutShippingName}
        couponCode={checkoutCouponCode}
        discountAmount={checkoutDiscountAmount}
        onSuccess={handleCheckoutSuccess}
        pixKey={siteSettings.pix_key}
      />

      {/* Modal de Fale Conosco */}
      <ContactModal 
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />

      {/* Modais de Políticas */}
      <InfoModals 
        isOpen={infoModalType !== null}
        onClose={() => setInfoModalType(null)}
        type={infoModalType}
      />

      {/* Quick View Modal */}
      <QuickViewModal 
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
        product={selectedProduct}
        onAddToCart={handleAddToCart}
      />

    </div>
  );
}
