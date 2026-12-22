"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import AdminCouponsTab from "@/components/AdminCouponsTab";
import AdminOrdersTab from "@/components/AdminOrdersTab";
import { 
  Sparkles, 
  Upload, 
  Tag, 
  FileText, 
  Layers, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft,
  Package,
  Trash2,
  Image as ImageIcon,
  Link as LinkIcon,
  Edit3,
  XCircle,
  Hash
} from "lucide-react";

interface ProductImage {
  id: string;
  url: string;
}

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  description: string;
  category: Category;
  images: ProductImage[];
  createdAt: string;
}

interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"products" | "banners" | "coupons" | "orders" | "settings">("products");
  
  // Product Form states
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState("10"); // Quantidade de estoque editável (padrão 10)
  
  // 4 Slots de imagem do produto
  const [image1, setImage1] = useState(""); // Capa (Obrigatória)
  const [image2, setImage2] = useState(""); 
  const [image3, setImage3] = useState(""); 
  const [image4, setImage4] = useState(""); 

  // Banner Form states
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [bannerLinkUrl, setBannerLinkUrl] = useState("#destaques");
  
  // File names for IA
  const [image1Name, setImage1Name] = useState("");
  const [bannerImageName, setBannerImageName] = useState("");
  
  // Site settings states
  const [domain, setDomain] = useState("femmijoias.com.br");
  const [instagram, setInstagram] = useState("@femmijoias.oficial");
  const [pixKey, setPixKey] = useState("contato@femmijoias.com.br");
  const [activeCoupon, setActiveCoupon] = useState("BEMVINDA10");
  const [couponDiscount, setCouponDiscount] = useState("10");
  const [freeShippingMin, setFreeShippingMin] = useState("350");
  const [contactEmail, setContactEmail] = useState("contato@femmijoias.com.br");
  const [contactPhone, setContactPhone] = useState("(11) 99999-9999");
  const [badge1Title, setBadge1Title] = useState("Frete Segurado Express");
  const [badge1Desc, setBadge1Desc] = useState("Entrega rápida com seguro total para todo o Brasil");
  const [badge2Title, setBadge2Title] = useState("Garantia FEMMI Premium");
  const [badge2Desc, setBadge2Desc] = useState("1 ano de garantia com certificado de autenticidade");
  const [badge3Title, setBadge3Title] = useState("Embalagem Especial FEMMI");
  const [badge3Desc, setBadge3Desc] = useState("Suas peças enviadas em embalagem exclusiva pronta para presentear");
  const [footerCopyright, setFooterCopyright] = useState("© 2026 Femmijoias Premium. Todos os direitos reservados | femmijoias.com.br");

  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  
  // UI States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalyzingBanner, setIsAnalyzingBanner] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  
  // Database States
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [bannersList, setBannersList] = useState<Banner[]>([]);
  const [isLoadingBanners, setIsLoadingBanners] = useState(true);

  // Carrega produtos do banco
  const fetchProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const response = await fetch("/api/admin/products");
      if (response.ok) {
        const data = await response.json();
        setProductsList(data);
      }
    } catch (err) {
      console.error("Erro ao carregar produtos:", err);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  // Carrega banners do banco
  const fetchBanners = async () => {
    setIsLoadingBanners(true);
    try {
      const response = await fetch("/api/admin/banners");
      if (response.ok) {
        const data = await response.json();
        setBannersList(data);
      }
    } catch (err) {
      console.error("Erro ao carregar banners:", err);
    } finally {
      setIsLoadingBanners(false);
    }
  };

  // Carrega configurações gerais do banco
  const fetchSettings = async () => {
    setIsLoadingSettings(true);
    try {
      const response = await fetch("/api/admin/settings");
      if (response.ok) {
        const data = await response.json();
        setDomain(data.domain || "");
        setInstagram(data.instagram || "");
        setPixKey(data.pix_key || "");
        setActiveCoupon(data.active_coupon || "");
        setCouponDiscount(data.coupon_discount || "");
        setFreeShippingMin(data.free_shipping_min || "");
        setContactEmail(data.contact_email || "");
        setContactPhone(data.contact_phone || "");
        setBadge1Title(data.badge1_title || "");
        setBadge1Desc(data.badge1_desc || "");
        setBadge2Title(data.badge2_title || "");
        setBadge2Desc(data.badge2_desc || "");
        setBadge3Title(data.badge3_title || "");
        setBadge3Desc(data.badge3_desc || "");
        setFooterCopyright(data.footer_copyright || "");
      }
    } catch (err) {
      console.error("Erro ao carregar configurações:", err);
    } finally {
      setIsLoadingSettings(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchBanners();
    fetchSettings();
  }, []);

  // Lida com arquivo de imagem selecionado localmente e converte para Base64
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, slot: 1 | 2 | 3 | 4) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        if (slot === 1) {
          setImage1(base64);
          setImage1Name(file.name);
        }
        if (slot === 2) setImage2(base64);
        if (slot === 3) setImage3(base64);
        if (slot === 4) setImage4(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBannerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerImage(reader.result as string);
        setBannerImageName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  // Chama a API de IA Vision para autopreenchimento (Usa imagem1 como capa)
  const handleAIAnalyze = async () => {
    if (!image1) {
      setMessage({ type: "error", text: "Selecione a imagem de capa (Slot 1) para analisar." });
      return;
    }

    setIsAnalyzing(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/ai-analyze-product", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          image: image1,
          imageName: image1Name,
          category: categoryName
        })
      });

      if (!response.ok) {
        throw new Error("Erro na análise da IA.");
      }

      const data = await response.json();

      setName(data.name || "");
      setPrice(data.price ? String(data.price) : "");
      setCategoryName(data.category || "");
      setSku(data.sku || "");
      setDescription(data.description || "");

      setMessage({ 
        type: "success", 
        text: "A IA analisou a foto da semijoia e gerou as informações comerciais!" 
      });
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: "error", 
        text: "Não foi possível analisar a imagem por IA. Tente preencher manualmente." 
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Chama a API de IA Vision para autopreencher banners
  const handleAIBannerAnalyze = async () => {
    if (!bannerImage) {
      setMessage({ type: "error", text: "Selecione a foto do banner para que a IA possa analisar e sugerir slogans." });
      return;
    }

    setIsAnalyzingBanner(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/ai-analyze-banner", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          image: bannerImage,
          imageName: bannerImageName
        })
      });

      if (!response.ok) {
        throw new Error("Erro na análise do banner.");
      }

      const data = await response.json();

      setBannerTitle(data.title || "");
      setBannerSubtitle(data.subtitle || "");
      setBannerLinkUrl(data.linkUrl || "#destaques");

      setMessage({
        type: "success",
        text: "A IA sugeriu slogans e copies de marketing incríveis para o seu banner!"
      });
    } catch (err) {
      console.error(err);
      setMessage({
        type: "error",
        text: "Falha na análise visual do banner por IA. Preencha os slogans manualmente."
      });
    } finally {
      setIsAnalyzingBanner(false);
    }
  };

  // Prepara formulário para Edição de Produto
  const startEditingProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    setName(prod.name);
    setSku(prod.sku);
    setPrice(String(prod.price));
    setCategoryName(prod.category?.name || "");
    setDescription(prod.description);
    setStock(String(prod.stock));
    
    // Distribui as imagens nos slots correspondentes
    setImage1(prod.images?.[0]?.url || "");
    setImage2(prod.images?.[1]?.url || "");
    setImage3(prod.images?.[2]?.url || "");
    setImage4(prod.images?.[3]?.url || "");

    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" }); // Rola suavemente para o formulário
  };

  const cancelEditing = () => {
    setEditingProductId(null);
    setName("");
    setSku("");
    setPrice("");
    setCategoryName("");
    setDescription("");
    setStock("10");
    setImage1("");
    setImage1Name("");
    setImage2("");
    setImage3("");
    setImage4("");
    setMessage(null);
  };

  // Submete cadastro ou edição do produto
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !sku || !price || !categoryName || !description || !image1) {
      setMessage({ type: "error", text: "Por favor, preencha todos os campos e adicione ao menos a imagem de capa." });
      return;
    }

    setIsSaving(true);
    setMessage(null);

    const activeImages = [image1, image2, image3, image4].filter(img => img.trim() !== "");

    try {
      const method = editingProductId ? "PUT" : "POST";
      const payload = editingProductId 
        ? { id: editingProductId, name, sku, price: Number(price), categoryName, description, images: activeImages, stock: Number(stock) }
        : { name, sku, price: Number(price), categoryName, description, images: activeImages, stock: Number(stock) };

      const response = await fetch("/api/admin/products", {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao salvar o produto.");
      }

      setMessage({ 
        type: "success", 
        text: editingProductId ? "Semijoia atualizada com sucesso no acervo!" : "Produto cadastrado com sucesso com as respectivas fotos!" 
      });
      
      // Limpa formulário
      cancelEditing();
      fetchProducts();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro interno ao salvar o produto." });
    } finally {
      setIsSaving(false);
    }
  };

  // Submete cadastro de novo Banner
  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle || !bannerImage) {
      setMessage({ type: "error", text: "Título e Imagem do Banner são obrigatórios." });
      return;
    }

    setIsSavingBanner(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/banners", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: bannerTitle,
          subtitle: bannerSubtitle || undefined,
          imageUrl: bannerImage,
          linkUrl: bannerLinkUrl || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao cadastrar o banner.");
      }

      setMessage({ type: "success", text: "Novo banner Hero cadastrado com sucesso!" });
      
      // Limpa formulário de banner
      setBannerTitle("");
      setBannerSubtitle("");
      setBannerImage("");
      setBannerImageName("");
      setBannerLinkUrl("#destaques");
      
      fetchBanners();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro ao salvar banner." });
    } finally {
      setIsSavingBanner(false);
    }
  };

  // Salva configurações do site em lote
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setMessage(null);

    const payload = {
      domain,
      instagram,
      pix_key: pixKey,
      active_coupon: activeCoupon,
      coupon_discount: couponDiscount,
      free_shipping_min: freeShippingMin,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      badge1_title: badge1Title,
      badge1_desc: badge1Desc,
      badge2_title: badge2Title,
      badge2_desc: badge2Desc,
      badge3_title: badge3Title,
      badge3_desc: badge3Desc,
      footer_copyright: footerCopyright
    };

    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao salvar configurações.");
      }

      setMessage({ type: "success", text: "Configurações gerais do site gravadas com sucesso no banco!" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro ao salvar configurações." });
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Exclui Banner por ID
  const handleDeleteBanner = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir permanentemente este banner do Hero?")) return;
    
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/banners?id=${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Não foi possível excluir o banner.");
      }

      setMessage({ type: "success", text: "Banner excluído com sucesso do carrossel." });
      fetchBanners();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro ao excluir o banner." });
    }
  };

  // Exclui Produto por ID
  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir permanentemente esta semijoia do acervo?")) return;
    
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/products?id=${id}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Não foi possível excluir o produto.");
      }

      setMessage({ type: "success", text: "Produto excluído com sucesso do acervo!" });
      fetchProducts();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro ao excluir o produto." });
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 selection:bg-brand-gold/30 dark:bg-stone-950 dark:text-stone-300">
      
      {/* Cabeçalho */}
      <header className="border-b border-stone-200 bg-white/80 py-4 backdrop-blur-md dark:border-stone-850 dark:bg-stone-950/80">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link 
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-600 hover:bg-stone-150 hover:text-stone-900 dark:border-stone-800 dark:text-stone-400 dark:hover:bg-stone-900 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="font-serif text-xl font-semibold tracking-wide text-stone-950 dark:text-white">
              FEMMI Admin <span className="font-sans text-xs font-light text-stone-500 uppercase tracking-widest ml-2">Painel de Controle</span>
            </h1>
          </div>
          
          {/* Controles da Direita */}
          <div className="flex items-center gap-4">
            {/* Navegação de Abas */}
            <div className="flex border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden bg-stone-100/50 dark:bg-stone-900/30 p-0.5">
              <button
                onClick={() => { setActiveTab("products"); setMessage(null); }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "products"
                    ? "bg-white text-stone-950 shadow-sm dark:bg-stone-900 dark:text-white"
                    : "text-stone-500 hover:text-stone-850 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                Gerenciar Produtos
              </button>
              <button
                onClick={() => { setActiveTab("banners"); setMessage(null); }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "banners"
                    ? "bg-white text-stone-950 shadow-sm dark:bg-stone-900 dark:text-white"
                    : "text-stone-500 hover:text-stone-850 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                Gerenciar Banners
              </button>
              <button
                onClick={() => { setActiveTab("coupons"); setMessage(null); }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "coupons"
                    ? "bg-white text-stone-950 shadow-sm dark:bg-stone-900 dark:text-white"
                    : "text-stone-500 hover:text-stone-850 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                Cupons
              </button>
              <button
                onClick={() => { setActiveTab("orders"); setMessage(null); }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "orders"
                    ? "bg-white text-stone-950 shadow-sm dark:bg-stone-900 dark:text-white"
                    : "text-stone-500 hover:text-stone-850 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                Pedidos
              </button>
              <button
                onClick={() => { setActiveTab("settings"); setMessage(null); }}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "settings"
                    ? "bg-white text-stone-950 shadow-sm dark:bg-stone-900 dark:text-white"
                    : "text-stone-500 hover:text-stone-850 dark:text-stone-400 dark:hover:text-stone-200"
                }`}
              >
                Configurações do Site
              </button>
            </div>
            
            {/* Botão Sair */}
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-stone-200 bg-white px-4 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 hover:border-red-200 dark:border-stone-800 dark:bg-stone-900 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:border-red-900"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        
        {/* Status Message */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`flex items-start gap-3 rounded-lg p-4 text-sm border ${
                message.type === "success" 
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:text-emerald-400" 
                  : "bg-red-500/10 text-red-600 border-red-500/25 dark:text-red-400"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <span className="font-semibold block">{message.type === "success" ? "Sucesso!" : "Aviso"}</span>
                <span>{message.text}</span>
              </div>
              <button 
                onClick={() => setMessage(null)} 
                className="text-stone-400 hover:text-stone-750 dark:hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ABA 1: PRODUTOS */}
        {activeTab === "products" && (
          <div className="space-y-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              
              {/* Card 4 Slots Imagem (Esquerda) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40">
                  <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white mb-2 flex items-center gap-2">
                    <Upload className="h-4 w-4 text-brand-gold" /> Fotos do Produto (Até 4 fotos)
                  </h3>
                  <p className="text-[11px] text-stone-400 dark:text-stone-500 mb-6">
                    A primeira imagem será a Capa Principal na vitrine. As demais serão exibidas no carrossel do Quick View.
                  </p>

                  <div className="space-y-6">
                    {/* Grid dos 4 Slots */}
                    <div className="grid grid-cols-2 gap-4">
                      
                      {/* Slot 1: Capa (Obrigatório) */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Capa (Slot 1) *</span>
                          {image1 && <button type="button" onClick={() => setImage1("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image1 ? (
                            <Image src={image1} alt="Capa" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <ImageIcon className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Upload
                                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 1)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 2: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 2</span>
                          {image2 && <button type="button" onClick={() => setImage2("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image2 ? (
                            <Image src={image2} alt="Foto 2" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 2)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 3: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 3</span>
                          {image3 && <button type="button" onClick={() => setImage3("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image3 ? (
                            <Image src={image3} alt="Foto 3" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 3)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 4: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 4</span>
                          {image4 && <button type="button" onClick={() => setImage4("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image4 ? (
                            <Image src={image4} alt="Foto 4" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 4)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>

                    {/* Links manuais */}
                    <div className="space-y-2 border-t border-stone-100 pt-4 dark:border-stone-850">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Ou links diretos das fotos</label>
                      <input 
                        type="text" 
                        placeholder="Link da Foto Capa (Slot 1)"
                        value={image1.startsWith("data:") ? "" : image1}
                        onChange={(e) => setImage1(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3 py-1.5 rounded text-[11px] focus:outline-none dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                    {/* Botão Autopreencher IA */}
                    <button
                      type="button"
                      disabled={!image1 || isAnalyzing}
                      onClick={handleAIAnalyze}
                      className="w-full inline-flex h-11 items-center justify-center rounded-lg bg-gradient-to-r from-brand-gold to-yellow-600 text-xs font-bold text-white transition-all shadow-md disabled:opacity-50 hover:brightness-105 gap-1.5 cursor-pointer"
                    >
                      {isAnalyzing ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                          Analisando com IA...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" /> Autopreencher com IA (Vision)
                        </>
                      )}
                    </button>

                  </div>
                </div>
              </div>

              {/* Form Dados (Direita) */}
              <div className="lg:col-span-7">
                <form onSubmit={handleSaveProduct} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-6">
                  <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white pb-3 border-b border-stone-100 dark:border-stone-850 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-brand-gold" /> 
                      {editingProductId ? "Alterar Detalhes da Semijoia" : "Detalhes do Novo Cadastro"}
                    </span>
                    {editingProductId && (
                      <button 
                        type="button" 
                        onClick={cancelEditing}
                        className="text-xs font-semibold text-red-500 hover:text-red-750 flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" /> Cancelar Alteração
                      </button>
                    )}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* Nome */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Nome da Semijoia <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: Anel Solitário Éden"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                    {/* SKU */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Código SKU <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: AN-EDEN-01"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                    {/* Categoria */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Categoria <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: Anéis, Colares, Brincos, Pulseiras"
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        list="categories-list"
                      />
                      <datalist id="categories-list">
                        <option value="Anéis" />
                        <option value="Colares" />
                        <option value="Brincos" />
                        <option value="Pulseiras" />
                      </datalist>
                    </div>

                    {/* Preço */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Preço (R$) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-3 text-xs text-stone-400">R$</span>
                        <input 
                          type="number" 
                          step="0.01"
                          required
                          placeholder="0,00"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="w-full bg-white border border-stone-300 pl-8 pr-3 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Quantidade em Estoque (Controle de Estoque real adicionado) */}
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-355 flex items-center gap-1">
                        <Hash className="h-3.5 w-3.5 text-brand-gold" /> Quantidade Inicial em Estoque <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="number" 
                        min="0"
                        required
                        placeholder="Ex: 10"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                  </div>

                  {/* Descrição */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-stone-355 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-brand-gold" /> Descrição Comercial de Alta Conversão <span className="text-red-500">*</span>
                    </label>
                    <textarea 
                      required
                      rows={4}
                      placeholder="Escreva detalhes persuasivos da semijoia ou use o preenchimento por IA..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white resize-none"
                    />
                  </div>

                  {/* Botões Salvar */}
                  <div className="flex justify-end pt-4 border-t border-stone-100 dark:border-stone-850 gap-3">
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="inline-flex h-11 items-center justify-center rounded border border-stone-300 text-xs font-semibold text-stone-750 hover:bg-stone-100 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-900 px-6 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex h-11 items-center justify-center rounded bg-stone-950 text-xs font-bold text-white hover:bg-brand-gold transition-colors dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white px-8 gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          {editingProductId ? <CheckCircle2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                          {editingProductId ? "Salvar Alterações" : "Cadastrar Produto"}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

            </div>

            {/* Listagem de Produtos Existentes */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-6">
              <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand-gold" /> Acervo Cadastrado ({productsList.length} semijoias)
              </h3>

              {isLoadingProducts ? (
                <div className="flex flex-col items-center justify-center py-20 text-stone-400 space-y-2">
                  <div className="h-6 w-6 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                  <span className="text-xs">Carregando catálogo de joias...</span>
                </div>
              ) : productsList.length === 0 ? (
                <div className="text-center py-16 text-stone-400 space-y-2">
                  <Package className="h-12 w-12 stroke-[1] mx-auto text-stone-300" />
                  <p className="text-sm">Nenhum produto cadastrado no momento.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-[10px] uppercase font-bold text-stone-500 tracking-wider">
                        <th className="py-3 px-4">Capa</th>
                        <th className="py-3 px-4">Nome</th>
                        <th className="py-3 px-4">SKU</th>
                        <th className="py-3 px-4">Categoria</th>
                        <th className="py-3 px-4">Galeria</th>
                        <th className="py-3 px-4 text-right">Preço</th>
                        <th className="py-3 px-4 text-center">Estoque</th>
                        <th className="py-3 px-4 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-850 text-xs">
                      {productsList.map((prod) => (
                        <tr key={prod.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-950/20">
                          <td className="py-3 px-4">
                            <div className="relative h-11 w-11 rounded overflow-hidden bg-stone-100 border border-stone-200 dark:border-stone-800">
                              {prod.images?.[0]?.url ? (
                                <Image 
                                  src={prod.images[0].url} 
                                  alt={prod.name} 
                                  fill 
                                  className="object-cover" 
                                />
                              ) : (
                                <Package className="h-5 w-5 text-stone-400 m-3" />
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-stone-950 dark:text-white">
                            {prod.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-[10px] text-stone-500">
                            {prod.sku}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 uppercase">
                              {prod.category?.name || "Geral"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-stone-500 text-center font-medium">
                            {prod.images ? prod.images.length : 0} fotos
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-stone-950 dark:text-white">
                            R$ {prod.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              prod.stock > 2 
                                ? "text-emerald-500 bg-emerald-500/10" 
                                : prod.stock > 0 
                                  ? "text-amber-500 bg-amber-500/10" 
                                  : "text-red-500 bg-red-500/10"
                            }`}>
                              {prod.stock} un
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => startEditingProduct(prod)}
                              className="p-1.5 border border-stone-200 hover:border-brand-gold hover:text-brand-gold rounded-full dark:border-stone-800 transition-colors cursor-pointer text-stone-400 mr-2"
                              title="Editar Semijoia"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="p-1.5 border border-stone-200 hover:border-red-500 hover:text-red-500 rounded-full dark:border-stone-800 transition-colors cursor-pointer text-stone-400"
                              title="Excluir Semijoia"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 2: BANNERS */}
        {activeTab === "banners" && (
          <div className="space-y-12">
            
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              
              {/* Formulário Novo Banner (Esquerda) */}
              <div className="lg:col-span-5">
                <form onSubmit={handleSaveBanner} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-6">
                  <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white pb-3 border-b border-stone-100 dark:border-stone-850 flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-brand-gold" /> Novo Banner do Hero
                  </h3>

                  {/* Banner Image upload */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                      Foto do Banner <span className="text-red-500">*</span>
                    </label>
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-stone-250 rounded-lg p-6 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden min-h-[160px] aspect-[16/6]">
                      {bannerImage ? (
                        <>
                          <div className="absolute inset-0 z-10 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                            <label className="bg-white text-stone-900 px-4 py-2 rounded text-xs font-bold cursor-pointer hover:bg-stone-100 shadow">
                              Alterar Imagem
                              <input type="file" accept="image/*" onChange={handleBannerImageUpload} className="hidden" />
                            </label>
                          </div>
                          <Image src={bannerImage} alt="Banner Preview" fill className="object-cover" />
                        </>
                      ) : (
                        <div className="space-y-1">
                          <Upload className="h-5 w-5 text-stone-400 mx-auto" />
                          <p className="text-[10px] text-stone-500">Envie o banner (Proporção widescreen)</p>
                          <label className="inline-block mt-2 bg-stone-950 text-white dark:bg-stone-200 dark:text-stone-950 px-3 py-1 rounded text-[10px] font-bold cursor-pointer hover:bg-brand-gold transition-all">
                            Enviar Arquivo
                            <input type="file" accept="image/*" onChange={handleBannerImageUpload} className="hidden" />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Ou link da imagem do banner</label>
                    <input 
                      type="text" 
                      placeholder="https://exemplo.com/banner.jpg"
                      value={bannerImage.startsWith("data:") ? "" : bannerImage}
                      onChange={(e) => setBannerImage(e.target.value)}
                      className="w-full bg-white border border-stone-300 px-3 py-2 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                    />
                  </div>

                  {/* Botão Autopreencher Banner com IA */}
                  <button
                    type="button"
                    disabled={!bannerImage || isAnalyzingBanner}
                    onClick={handleAIBannerAnalyze}
                    className="w-full inline-flex h-11 items-center justify-center rounded-lg bg-gradient-to-r from-brand-gold to-yellow-600 text-xs font-bold text-white transition-all shadow-md disabled:opacity-50 hover:brightness-105 gap-1.5 cursor-pointer"
                  >
                    {isAnalyzingBanner ? (
                      <>
                        <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                        Analisando Imagem do Banner...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" /> Sugerir Slogans com IA (Visão)
                      </>
                    )}
                  </button>

                  {/* Título */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                      Título (Frase de Destaque) <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: A essência do luxo eterno"
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                      className="w-full bg-white border border-stone-300 px-3.5 py-2 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                    />
                  </div>

                  {/* Subtítulo */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                      Subtítulo (Frase Menor)
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ex: Peças autorais banhadas a ouro 18k e ródio nobre."
                      value={bannerSubtitle}
                      onChange={(e) => setBannerSubtitle(e.target.value)}
                      className="w-full bg-white border border-stone-300 px-3.5 py-2 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                    />
                  </div>

                  {/* LinkUrl */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-stone-350 flex items-center gap-1.5">
                      <LinkIcon className="h-3.5 w-3.5 text-brand-gold" /> Link de Destino do Clique
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ex: #destaques ou #curadoria"
                      value={bannerLinkUrl}
                      onChange={(e) => setBannerLinkUrl(e.target.value)}
                      className="w-full bg-white border border-stone-300 px-3.5 py-2 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                    />
                  </div>

                  {/* Salvar Banner */}
                  <div className="pt-2 border-t border-stone-100 dark:border-stone-850 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingBanner}
                      className="inline-flex h-11 items-center justify-center rounded bg-stone-950 text-xs font-bold text-white hover:bg-brand-gold transition-colors dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold px-6 gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingBanner ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                          Salvando Banner...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" /> Ativar Banner no Hero
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Listagem de Banners (Direita) */}
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-6">
                  <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white flex items-center gap-2">
                    <Layers className="h-4 w-4 text-brand-gold" /> Banners Ativos do Carrossel ({bannersList.length})
                  </h3>

                  {isLoadingBanners ? (
                    <div className="flex flex-col items-center justify-center py-20 text-stone-400 space-y-2">
                      <div className="h-6 w-6 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                      <span className="text-xs">Carregando banners...</span>
                    </div>
                  ) : bannersList.length === 0 ? (
                    <div className="text-center py-16 text-stone-450 border-2 border-dashed border-stone-200 dark:border-stone-850 rounded-lg space-y-2">
                      <ImageIcon className="h-10 w-10 stroke-[1.2] mx-auto text-stone-400" />
                      <p className="text-sm font-semibold">Nenhum banner personalizado cadastrado.</p>
                      <span className="text-xs text-stone-500 block max-w-xs mx-auto">
                        O carrossel do Hero Section está usando os slides padrões de fallback. Adicione um acima para substituí-los!
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {bannersList.map((banner) => (
                        <div 
                          key={banner.id}
                          className="flex gap-4 rounded-lg bg-stone-50/50 p-4 border border-stone-200/50 dark:bg-stone-950/20 dark:border-stone-850 items-center justify-between"
                        >
                          <div className="flex gap-4 items-center min-w-0">
                            {/* Banner Thumbnail */}
                            <div className="relative h-14 w-28 flex-shrink-0 overflow-hidden rounded bg-stone-100 border border-stone-250/50">
                              <Image 
                                src={banner.imageUrl} 
                                alt={banner.title} 
                                fill 
                                className="object-cover" 
                              />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-semibold text-stone-900 dark:text-white truncate">{banner.title}</h4>
                              <p className="text-[10px] text-stone-450 truncate mt-0.5">{banner.subtitle || "Sem subtítulo"}</p>
                              <span className="inline-flex items-center gap-1 text-[9px] text-brand-gold mt-1.5 font-bold">
                                <LinkIcon className="h-2.5 w-2.5" /> {banner.linkUrl}
                              </span>
                            </div>
                          </div>

                          {/* Excluir button */}
                          <button
                            onClick={() => handleDeleteBanner(banner.id)}
                            className="p-2 border border-stone-200 hover:border-red-500 hover:text-red-500 rounded-full dark:border-stone-800 transition-colors cursor-pointer text-stone-400"
                            title="Remover Banner"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ABA 3: CONFIGURAÇÕES GERAIS */}
        {activeTab === "settings" && (
          <div className="space-y-8">
            <form onSubmit={handleSaveSettings} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-8">
              
              <div className="border-b border-stone-100 pb-3 dark:border-stone-850 flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-gold" /> Configurações Gerais do Site
                </h3>
                <span className="text-[10px] text-stone-400 dark:text-stone-500 uppercase tracking-widest">Controle de Textos e Políticas</span>
              </div>

              {isLoadingSettings ? (
                <div className="flex flex-col items-center justify-center py-20 text-stone-400 space-y-2">
                  <div className="h-6 w-6 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                  <span className="text-xs">Buscando configurações ativas...</span>
                </div>
              ) : (
                <div className="space-y-8">
                  
                  {/* Seção 1: Identidade e Pix */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">1. Identidade de Marca & Chave PIX</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Domínio da Loja</label>
                        <input 
                          type="text" 
                          required
                          value={domain}
                          onChange={(e) => setDomain(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Instagram Oficial</label>
                        <input 
                          type="text" 
                          required
                          value={instagram}
                          onChange={(e) => setInstagram(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-750 dark:text-stone-350 text-brand-gold font-bold">Chave PIX de Recebimento</label>
                        <input 
                          type="text" 
                          required
                          placeholder="CNPJ, E-mail, Celular ou Aleatória"
                          value={pixKey}
                          onChange={(e) => setPixKey(e.target.value)}
                          className="w-full bg-white border border-brand-gold/60 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white font-semibold"
                        />
                      </div>

                    </div>
                  </div>

                  {/* Seção 2: Cupons e Frete */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">2. Promoções & Política de Frete</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Cupom de Desconto Inicial</label>
                        <input 
                          type="text" 
                          required
                          value={activeCoupon}
                          onChange={(e) => setActiveCoupon(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Valor de Desconto (%)</label>
                        <input 
                          type="number" 
                          required
                          min="0"
                          max="100"
                          value={couponDiscount}
                          onChange={(e) => setCouponDiscount(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Mínimo para Frete Grátis (R$)</label>
                        <input 
                          type="number" 
                          required
                          min="0"
                          value={freeShippingMin}
                          onChange={(e) => setFreeShippingMin(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                    </div>
                  </div>

                  {/* Seção 3: Canais de Atendimento */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">3. Canais de Atendimento ao Cliente</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">E-mail de Contato</label>
                        <input 
                          type="email" 
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Telefone / WhatsApp</label>
                        <input 
                          type="text" 
                          required
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>

                    </div>
                  </div>

                  {/* Seção 4: Trust Badges */}
                  <div className="space-y-6">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">4. Selos de Confiança (Landing Page)</h4>
                    
                    <div className="grid grid-cols-1 gap-6 border-t border-stone-100 pt-4 dark:border-stone-850">
                      {/* Selo 1 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-1 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 1: Título</label>
                          <input 
                            type="text" 
                            required
                            value={badge1Title}
                            onChange={(e) => setBadge1Title(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 1: Descrição</label>
                          <input 
                            type="text" 
                            required
                            value={badge1Desc}
                            onChange={(e) => setBadge1Desc(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Selo 2 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-stone-100/50 pt-4 dark:border-stone-850/50">
                        <div className="md:col-span-1 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 2: Título</label>
                          <input 
                            type="text" 
                            required
                            value={badge2Title}
                            onChange={(e) => setBadge2Title(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 2: Descrição</label>
                          <input 
                            type="text" 
                            required
                            value={badge2Desc}
                            onChange={(e) => setBadge2Desc(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Selo 3 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-stone-100/50 pt-4 dark:border-stone-850/50">
                        <div className="md:col-span-1 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 3: Título</label>
                          <input 
                            type="text" 
                            required
                            value={badge3Title}
                            onChange={(e) => setBadge3Title(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Selo 3: Descrição</label>
                          <input 
                            type="text" 
                            required
                            value={badge3Desc}
                            onChange={(e) => setBadge3Desc(e.target.value)}
                            className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Seção 5: Rodapé */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">5. Rodapé & Direitos Autorais</h4>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">Texto de Copyright do Rodapé</label>
                      <input 
                        type="text" 
                        required
                        value={footerCopyright}
                        onChange={(e) => setFooterCopyright(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Botão de Enviar */}
                  <div className="flex justify-end pt-4 border-t border-stone-100 dark:border-stone-850">
                    <button
                      type="submit"
                      disabled={isSavingSettings}
                      className="inline-flex h-11 items-center justify-center rounded bg-stone-950 text-xs font-bold text-white hover:bg-brand-gold transition-colors dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white px-8 gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingSettings ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                          Salvando Configurações...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Salvar Configurações Gerais
                        </>
                      )}
                    </button>
                  </div>

                </div>
              )}
            </form>
          </div>
        )}

        {activeTab === "coupons" && <AdminCouponsTab />}
        {activeTab === "orders" && <AdminOrdersTab />}

      </main>
    </div>
  );
}
