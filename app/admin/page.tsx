"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import AdminDashboardTab from "@/components/AdminDashboardTab";
import AdminAnalyticsTab from "@/components/AdminAnalyticsTab";
import AdminAiStudioTab from "@/components/AdminAiStudioTab";
import AdminCouponsTab from "@/components/AdminCouponsTab";
import AdminOrdersTab from "@/components/AdminOrdersTab";
import AdminCustomersTab from "@/components/AdminCustomersTab";
import AdminReviewsTab from "@/components/AdminReviewsTab";
import AdminCategoriesTab from "@/components/AdminCategoriesTab";
import AdminUsersTab from "@/components/AdminUsersTab";
import MediaVideo from "@/components/MediaVideo";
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
  Hash,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Star,
  Settings,
  ExternalLink,
  LogOut,
  Power,
  BarChart3,
  Video,
  FolderTree,
  ShieldCheck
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
  videoUrl?: string | null;
  weightGrams?: number;
  heightCm?: number;
  widthCm?: number;
  lengthCm?: number;
  variants?: {
    id: string;
    name: string;
    value: string;
    priceAdjustment: number;
  }[];
  createdAt: string;
}

interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  videoUrl?: string | null;
  linkUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "analytics"
    | "ai_studio"
    | "orders"
    | "products"
    | "categories"
    | "banners"
    | "coupons"
    | "customers"
    | "reviews"
    | "admins"
    | "settings"
  >("dashboard");
  
  // Categorias padrão da FEMMI (unidas às categorias já existentes no banco)
  const DEFAULT_CATEGORIES = [
    "Anéis",
    "Colares",
    "Brincos",
    "Pulseiras",
    "Conjuntos",
    "Tornozeleiras",
    "Pingentes",
    "Prata 925",
  ];

  // Máscaras de formulário
  const formatBRLMask = (raw: string): string => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    const cents = parseInt(digits, 10) / 100;
    return cents.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatNumberToBRL = (val: number | string | undefined): string => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return "";
    return num.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const parseBRLToNumber = (masked: string): number => {
    if (!masked) return 0;
    const normalized = masked.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : 0;
  };

  const maskSKU = (raw: string): string =>
    raw
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Z0-9-]/g, "");

  const maskInteger = (raw: string): string => raw.replace(/\D/g, "");

  const maskDecimal = (raw: string): string => {
    const cleaned = raw.replace(/[^0-9.,]/g, "").replace(".", ",");
    const parts = cleaned.split(",");
    return parts.length > 2 ? `${parts[0]},${parts.slice(1).join("")}` : cleaned;
  };

  const parseDecimal = (val: string, fallback: number): number => {
    const num = Number(val.replace(",", "."));
    return Number.isFinite(num) && num > 0 ? num : fallback;
  };

  // Product Form states
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [categoryName, setCategoryName] = useState("Anéis");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState("10"); // Quantidade de estoque editável (padrão 10)
  // Dimensões para cálculo de frete (SuperFrete & Melhor Envio — padrão caixinha Mini Envios)
  const [weightGrams, setWeightGrams] = useState("50");
  const [heightCm, setHeightCm] = useState("3");
  const [widthCm, setWidthCm] = useState("12");
  const [lengthCm, setLengthCm] = useState("16");
  const [productVariants, setProductVariants] = useState<
    { name: string; value: string; priceAdjustment: string }[]
  >([]);
  
  // 4 Slots de imagem + Vídeo opcional do produto
  const [image1, setImage1] = useState(""); // Capa (Obrigatória)
  const [image2, setImage2] = useState(""); 
  const [image3, setImage3] = useState(""); 
  const [image4, setImage4] = useState(""); 
  const [productVideoUrl, setProductVideoUrl] = useState("");
  const [isUploadingProductVideo, setIsUploadingProductVideo] = useState(false);
  const [productVideoError, setProductVideoError] = useState<string | null>(null);

  // Banner Form states
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [bannerVideoUrl, setBannerVideoUrl] = useState("");
  const [isUploadingBannerVideo, setIsUploadingBannerVideo] = useState(false);
  const [bannerVideoError, setBannerVideoError] = useState<string | null>(null);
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
  const [metaDomainVerification, setMetaDomainVerification] = useState("");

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
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>("TODAS");
  const [inventorySearch, setInventorySearch] = useState<string>("");
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [bannersList, setBannersList] = useState<Banner[]>([]);
  const [isLoadingBanners, setIsLoadingBanners] = useState(true);

  // Carrega categorias do banco
  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/admin/categories");
      if (response.ok) {
        const data = await response.json();
        setCategoriesList(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Erro ao carregar categorias:", err);
    }
  };

  // Carrega produtos do banco (sem cache para refletir atualizações imediatamente)
  const fetchProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const response = await fetch("/api/admin/products", { cache: "no-store" });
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
        setMetaDomainVerification(data.meta_domain_verification || "");
      }
    } catch (err) {
      console.error("Erro ao carregar configurações:", err);
    } finally {
      setIsLoadingSettings(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchBanners();
    fetchSettings();
  }, []);

  // Comprime imagem no navegador (máx 1400px, WebP/JPEG) para salvar rápido e nunca estourar limite de payload
  const readAndCompressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const rawDataUrl = reader.result as string;
        const img = new window.Image();
        img.onload = () => {
          const MAX_DIM = 1800;
          let { width, height } = img;
          if (width > MAX_DIM || height > MAX_DIM) {
            const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/webp", 0.9);
          resolve(compressed.startsWith("data:image/webp") ? compressed : canvas.toDataURL("image/jpeg", 0.9));
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  // Distribui 1 ou várias fotos selecionadas de uma vez nos 4 slots
  const handleMultiImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    startSlot?: 1 | 2 | 3 | 4
  ) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    if (files.length === 0) return;

    const slots = [image1, image2, image3, image4];
    const setters = [setImage1, setImage2, setImage3, setImage4];
    const compressedList = await Promise.all(files.slice(0, 4).map(readAndCompressImage));

    if (startSlot) {
      // Começa no slot clicado e preenche os seguintes se o usuário escolheu várias fotos
      compressedList.forEach((dataUrl, i) => {
        const idx = startSlot - 1 + i;
        if (idx < 4) {
          setters[idx](dataUrl);
          if (idx === 0) setImage1Name(files[i].name);
        }
      });
      return;
    }

    // Seleção em lote: preenche primeiro os slots vazios; se todos estiverem cheios, substitui a partir do Slot 1
    const emptyIndexes = slots
      .map((val, idx) => (!val ? idx : -1))
      .filter((idx) => idx !== -1);
    const targetIndexes = emptyIndexes.length > 0 ? emptyIndexes : [0, 1, 2, 3];

    compressedList.forEach((dataUrl, i) => {
      const slotIdx = targetIndexes[i];
      if (slotIdx !== undefined && slotIdx < 4) {
        setters[slotIdx](dataUrl);
        if (slotIdx === 0) setImage1Name(files[i].name);
      }
    });
  };

  // Troca uma foto adicional (Slot 2, 3 ou 4) para ser a Capa Principal (Slot 1)
  const promoteToCover = (slot: 2 | 3 | 4) => {
    const prevCover = image1;
    if (slot === 2 && image2) {
      setImage1(image2);
      setImage2(prevCover);
    } else if (slot === 3 && image3) {
      setImage1(image3);
      setImage3(prevCover);
    } else if (slot === 4 && image4) {
      setImage1(image4);
      setImage4(prevCover);
    }
  };

  // Lida com arquivo de imagem selecionado localmente (suporta 1 ou várias fotos)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, slot: 1 | 2 | 3 | 4) => {
    void handleMultiImageUpload(e, slot);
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

  // Upload direto de vídeo (MP4 / WebM / MOV) para Supabase Storage via URL assinada
  const handleVideoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "product" | "banner"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      setMessage({
        type: "error",
        text: "O vídeo excede 50 MB. Use um vídeo mais curto (5 a 20s) ou cole um link do YouTube Shorts / Vimeo.",
      });
      return;
    }

    const setUploading =
      target === "product" ? setIsUploadingProductVideo : setIsUploadingBannerVideo;
    const setUrl = target === "product" ? setProductVideoUrl : setBannerVideoUrl;
    const setVideoErr = target === "product" ? setProductVideoError : setBannerVideoError;

    setUploading(true);
    setVideoErr(null);
    setMessage(null);

    try {
      const signRes = await fetch("/api/admin/upload-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "video/mp4",
          size: file.size,
          folder: target === "product" ? "products" : "banners",
        }),
      });

      const signData = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signData.error || "Não foi possível preparar o upload do vídeo.");
      }

      const putRes = await fetch(signData.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "video/mp4",
          "x-upsert": "true",
        },
        body: file,
      });

      if (!putRes.ok) {
        const errBody = await putRes.text().catch(() => "");
        throw new Error(
          `Falha ao enviar o arquivo de vídeo (${putRes.status}). ${errBody.slice(0, 120)}`
        );
      }

      setUrl(signData.publicUrl);
      setMessage({
        type: "success",
        text: "Vídeo enviado com sucesso! Agora preencha o título e clique em salvar para publicar.",
      });
    } catch (err: any) {
      console.error("Erro no upload de vídeo:", err);
      const errMsg =
        err.message ||
        "Erro ao enviar vídeo. Você também pode colar um link direto MP4, YouTube Shorts ou Vimeo.";
      setVideoErr(errMsg);
      setMessage({ type: "error", text: errMsg });
    } finally {
      setUploading(false);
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
      setPrice(data.price ? formatNumberToBRL(data.price) : "");
      setCategoryName(data.category || "Anéis");
      setIsCustomCategory(false);
      setSku(data.sku ? maskSKU(String(data.sku)) : "");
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
    setSku(maskSKU(prod.sku));
    setPrice(formatNumberToBRL(prod.price));
    setCategoryName(prod.category?.name || "Anéis");
    setIsCustomCategory(false);
    setDescription(prod.description);
    setStock(String(prod.stock));
    setWeightGrams(String(prod.weightGrams || 50));
    setHeightCm(String(prod.heightCm || 3).replace(".", ","));
    setWidthCm(String(prod.widthCm || 12).replace(".", ","));
    setLengthCm(String(prod.lengthCm || 16).replace(".", ","));
    setProductVariants(
      (prod.variants || []).map((v) => ({
        name: v.name,
        value: v.value,
        priceAdjustment: v.priceAdjustment ? formatNumberToBRL(v.priceAdjustment) : "",
      }))
    );
    
    // Distribui as imagens nos slots correspondentes
    setImage1(prod.images?.[0]?.url || "");
    setImage2(prod.images?.[1]?.url || "");
    setImage3(prod.images?.[2]?.url || "");
    setImage4(prod.images?.[3]?.url || "");
    setProductVideoUrl(prod.videoUrl || "");

    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" }); // Rola suavemente para o formulário
  };

  const cancelEditing = () => {
    setEditingProductId(null);
    setName("");
    setSku("");
    setPrice("");
    setCategoryName("Anéis");
    setIsCustomCategory(false);
    setDescription("");
    setStock("10");
    setWeightGrams("50");
    setHeightCm("3");
    setWidthCm("12");
    setLengthCm("16");
    setProductVariants([]);
    setImage1("");
    setImage1Name("");
    setImage2("");
    setImage3("");
    setImage4("");
    setProductVideoUrl("");
    setMessage(null);
  };

  // Submete cadastro ou edição do produto
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = parseBRLToNumber(price);
    if (!name || !sku || numericPrice <= 0 || !categoryName.trim() || !description || !image1) {
      setMessage({ type: "error", text: "Por favor, preencha todos os campos obrigatórios (incluindo preço válido) e adicione ao menos a imagem de capa." });
      return;
    }

    setIsSaving(true);
    setMessage(null);

    const activeImages = [image1, image2, image3, image4].filter(img => img.trim() !== "");

    try {
      const method = editingProductId ? "PUT" : "POST";
      const cleanVariants = productVariants
        .filter((v) => v.name.trim() && v.value.trim())
        .map((v) => ({
          name: v.name.trim(),
          value: v.value.trim(),
          priceAdjustment: parseBRLToNumber(v.priceAdjustment),
        }));
      const shippingDimensions = {
        weightGrams: Math.max(10, parseInt(weightGrams, 10) || 50),
        heightCm: Math.max(1, parseDecimal(heightCm, 3)),
        widthCm: Math.max(10, parseDecimal(widthCm, 12)),
        lengthCm: Math.max(15, parseDecimal(lengthCm, 16)),
      };
      const payload = editingProductId 
        ? { id: editingProductId, name, sku: maskSKU(sku), price: numericPrice, categoryName: categoryName.trim(), description, images: activeImages, videoUrl: productVideoUrl.trim() || null, stock: parseInt(stock, 10) || 0, variants: cleanVariants, ...shippingDimensions }
        : { name, sku: maskSKU(sku), price: numericPrice, categoryName: categoryName.trim(), description, images: activeImages, videoUrl: productVideoUrl.trim() || null, stock: parseInt(stock, 10) || 0, variants: cleanVariants, ...shippingDimensions };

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
      fetchCategories();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Erro interno ao salvar o produto." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditBanner = (b: Banner) => {
    setEditingBannerId(b.id);
    setBannerTitle(b.title);
    setBannerSubtitle(b.subtitle || "");
    setBannerImage(b.imageUrl || "");
    setBannerVideoUrl(b.videoUrl || "");
    setBannerLinkUrl(b.linkUrl || "#destaques");
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditingBanner = () => {
    setEditingBannerId(null);
    setBannerTitle("");
    setBannerSubtitle("");
    setBannerImage("");
    setBannerImageName("");
    setBannerVideoUrl("");
    setBannerLinkUrl("#destaques");
  };

  const handleToggleBannerActive = async (b: Banner) => {
    setMessage(null);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: b.id, isActive: !b.isActive }),
      });
      if (res.ok) {
        setMessage({
          type: "success",
          text: `Banner "${b.title}" ${!b.isActive ? "ativado" : "pausado"} com sucesso!`,
        });
        fetchBanners();
      }
    } catch {
      setMessage({ type: "error", text: "Erro ao alterar status do banner." });
    }
  };

  // Submete cadastro ou edição de Banner
  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle || (!bannerImage.trim() && !bannerVideoUrl.trim())) {
      setMessage({ type: "error", text: "Título e ao menos uma Imagem ou Vídeo do Banner são obrigatórios." });
      return;
    }

    setIsSavingBanner(true);
    setMessage(null);

    try {
      const method = editingBannerId ? "PATCH" : "POST";
      const payload = editingBannerId
        ? {
            id: editingBannerId,
            title: bannerTitle,
            subtitle: bannerSubtitle || null,
            imageUrl: bannerImage.trim(),
            videoUrl: bannerVideoUrl.trim() || null,
            linkUrl: bannerLinkUrl || "#destaques",
          }
        : {
            title: bannerTitle,
            subtitle: bannerSubtitle || undefined,
            imageUrl: bannerImage.trim(),
            videoUrl: bannerVideoUrl.trim() || undefined,
            linkUrl: bannerLinkUrl || undefined,
          };

      const response = await fetch("/api/admin/banners", {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao salvar o banner.");
      }

      setMessage({
        type: "success",
        text: editingBannerId
          ? "Banner atualizado com sucesso!"
          : "Novo banner Hero cadastrado com sucesso!",
      });

      cancelEditingBanner();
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
      footer_copyright: footerCopyright,
      meta_domain_verification: metaDomainVerification.trim()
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

  const NAV_ITEMS: {
    id:
      | "dashboard"
      | "analytics"
      | "ai_studio"
      | "orders"
      | "products"
      | "categories"
      | "banners"
      | "coupons"
      | "customers"
      | "reviews"
      | "admins"
      | "settings";
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "dashboard", label: "Visão Geral", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "ai_studio", label: "IA de Vendas", icon: <Sparkles className="h-4 w-4" /> },
    { id: "orders", label: "Pedidos & Envios", icon: <ShoppingBag className="h-4 w-4" /> },
    { id: "products", label: "Produtos", icon: <Package className="h-4 w-4" /> },
    { id: "categories", label: "Categorias", icon: <FolderTree className="h-4 w-4" /> },
    { id: "banners", label: "Banners", icon: <ImageIcon className="h-4 w-4" /> },
    { id: "coupons", label: "Cupons", icon: <Tag className="h-4 w-4" /> },
    { id: "customers", label: "Clientes & Leads", icon: <Users className="h-4 w-4" /> },
    { id: "reviews", label: "Avaliações (UGC)", icon: <Star className="h-4 w-4" /> },
    { id: "admins", label: "Administradores", icon: <ShieldCheck className="h-4 w-4" /> },
    { id: "settings", label: "Configurações", icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="admin-theme min-h-screen bg-[#faf8f5] text-[#24201c] selection:bg-brand-gold/30 flex flex-col lg:flex-row">
      {/* Sidebar Executiva Desktop — Off-White */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#f3efe9] text-[#24201c] border-r border-[#e5dfd5] z-40">
        <div className="h-20 px-6 flex items-center justify-between border-b border-[#e5dfd5]">
          <div>
            <span className="text-xl font-bold tracking-[0.22em] text-[#1f1b18] block">
              FEMMI
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold-dark">
              Ateliê Admin Suite
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMessage(null);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-white text-[#1f1b18] border border-brand-gold/50 shadow-xs"
                    : "text-stone-600 hover:bg-white/70 hover:text-[#1f1b18]"
                }`}
              >
                <span className={isActive ? "text-brand-gold-dark" : "text-stone-500"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#e5dfd5] space-y-2">
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#ddd5c9] bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-brand-gold hover:text-brand-gold-dark transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Ver Loja ao Vivo
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sair do Painel
          </button>
        </div>
      </aside>

      {/* Wrapper do Conteúdo Principal */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar Mobile + Título da Seção — Off-White */}
        <header className="sticky top-0 z-30 border-b border-[#e5dfd5] bg-[#faf8f5]/95 backdrop-blur-md">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#ddd5c9] bg-white text-stone-600"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <h1 className="text-lg sm:text-xl font-semibold text-[#1f1b18]">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label || "FEMMI Admin"}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="lg:hidden inline-flex h-8 items-center gap-1 rounded-lg border border-[#ddd5c9] bg-white px-3 text-xs font-semibold text-stone-700"
              >
                Loja <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="lg:hidden inline-flex h-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-600"
              >
                Sair
              </button>
            </div>
          </div>

          {/* Navegação Horizontal Mobile */}
          <div className="lg:hidden flex gap-1.5 overflow-x-auto no-scrollbar px-4 pb-3">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMessage(null);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-white text-[#1f1b18] border border-brand-gold shadow-2xs"
                      : "bg-[#f3efe9] border border-[#e5dfd5] text-stone-600"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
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
                  <p className="text-[11px] text-stone-400 dark:text-stone-500 mb-4">
                    Selecione até 4 fotos de uma vez ou adicione individualmente. A Foto 1 será a Capa Principal na vitrine.
                  </p>

                  {/* Botão Seleção Múltipla em Lote */}
                  <label className="mb-5 flex items-center justify-center gap-2 w-full rounded-lg border-2 border-dashed border-brand-gold/50 bg-[#faf7f2] hover:bg-brand-gold/10 px-4 py-3 text-xs font-semibold text-stone-800 transition-colors cursor-pointer">
                    <Upload className="h-4 w-4 text-brand-gold" />
                    <span>Selecionar várias fotos de uma vez (até 4)</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleMultiImageUpload(e)}
                      className="hidden"
                    />
                  </label>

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
                                <input type="file" accept="image/*" multiple onChange={(e) => handleImageUpload(e, 1)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 2: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 2</span>
                          <span className="flex items-center gap-2">
                            {image2 && <button type="button" onClick={() => promoteToCover(2)} className="text-brand-gold text-[9px] lowercase hover:underline cursor-pointer">capa</button>}
                            {image2 && <button type="button" onClick={() => setImage2("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                          </span>
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image2 ? (
                            <Image src={image2} alt="Foto 2" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" multiple onChange={(e) => handleImageUpload(e, 2)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 3: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 3</span>
                          <span className="flex items-center gap-2">
                            {image3 && <button type="button" onClick={() => promoteToCover(3)} className="text-brand-gold text-[9px] lowercase hover:underline cursor-pointer">capa</button>}
                            {image3 && <button type="button" onClick={() => setImage3("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                          </span>
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image3 ? (
                            <Image src={image3} alt="Foto 3" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" multiple onChange={(e) => handleImageUpload(e, 3)} className="hidden" />
                              </label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Slot 4: Adicional */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex justify-between items-center">
                          <span>Foto 4</span>
                          <span className="flex items-center gap-2">
                            {image4 && <button type="button" onClick={() => promoteToCover(4)} className="text-brand-gold text-[9px] lowercase hover:underline cursor-pointer">capa</button>}
                            {image4 && <button type="button" onClick={() => setImage4("")} className="text-red-500 text-[9px] lowercase hover:underline cursor-pointer">remover</button>}
                          </span>
                        </label>
                        <div className="flex flex-col items-center justify-center border border-dashed border-stone-300 rounded-lg p-2 bg-stone-50/50 dark:border-stone-800 dark:bg-stone-950/20 text-center relative overflow-hidden aspect-square">
                          {image4 ? (
                            <Image src={image4} alt="Foto 4" fill className="object-cover" />
                          ) : (
                            <div className="p-2 space-y-1 text-center">
                              <Plus className="h-5 w-5 text-stone-400 mx-auto" />
                              <label className="text-[10px] font-bold text-stone-600 hover:text-brand-gold dark:text-stone-350 cursor-pointer block">
                                Adicionar
                                <input type="file" accept="image/*" multiple onChange={(e) => handleImageUpload(e, 4)} className="hidden" />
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

                    {/* Vídeo da Joia (Opcional) */}
                    <div className="space-y-2.5 border-t border-stone-100 pt-4 dark:border-stone-850">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                          <Video className="h-3.5 w-3.5 text-brand-gold" /> Vídeo da Joia (Opcional)
                        </label>
                        {productVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setProductVideoUrl("")}
                            className="text-[10px] font-semibold text-red-500 hover:underline cursor-pointer"
                          >
                            Remover vídeo
                          </button>
                        )}
                      </div>

                      {productVideoUrl ? (
                        <div className="relative aspect-video rounded-lg overflow-hidden border border-stone-200 bg-black">
                          <MediaVideo url={productVideoUrl} poster={image1 || undefined} mode="product" title="Prévia do vídeo da joia" />
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 border-2 border-dashed border-stone-250 rounded-lg p-3 bg-stone-50/70 hover:border-brand-gold/60 transition-colors cursor-pointer text-xs font-semibold text-stone-700">
                          {isUploadingProductVideo ? (
                            <>
                              <div className="h-4 w-4 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                              Enviando vídeo...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 text-brand-gold" />
                              Enviar vídeo (.mp4, .webm, .mov — até 50MB)
                            </>
                          )}
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            disabled={isUploadingProductVideo}
                            onChange={(e) => handleVideoUpload(e, "product")}
                            className="hidden"
                          />
                        </label>
                      )}

                      <input
                        type="text"
                        placeholder="Ou cole o link do vídeo (MP4, YouTube Shorts ou Vimeo)"
                        value={productVideoUrl}
                        onChange={(e) => {
                          setProductVideoError(null);
                          setProductVideoUrl(e.target.value);
                        }}
                        className="w-full bg-white border border-stone-300 px-3 py-1.5 rounded text-[11px] focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                      {productVideoError && (
                        <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
                          {productVideoError}
                        </p>
                      )}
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
                        placeholder="Ex: BR-ARG-01"
                        value={sku}
                        onChange={(e) => setSku(maskSKU(e.target.value))}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs uppercase font-mono focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                    {/* Categoria (Select autopreenchido + opção de nova categoria) */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Categoria <span className="text-red-500">*</span>
                      </label>
                      {!isCustomCategory ? (
                        <select
                          required
                          value={categoryName}
                          onChange={(e) => {
                            if (e.target.value === "__NEW__") {
                              setIsCustomCategory(true);
                              setCategoryName("");
                            } else {
                              setCategoryName(e.target.value);
                            }
                          }}
                          className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        >
                          {Array.from(
                            new Set([
                              ...categoriesList.map((c) => c.name),
                              ...DEFAULT_CATEGORIES,
                              ...productsList.map((p) => p.category?.name).filter(Boolean) as string[],
                              ...(categoryName && !DEFAULT_CATEGORIES.includes(categoryName) ? [categoryName] : []),
                            ])
                          ).map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          <option value="__NEW__">+ Criar nova categoria...</option>
                        </select>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            placeholder="Digite a nova categoria"
                            value={categoryName}
                            onChange={(e) => setCategoryName(e.target.value)}
                            className="flex-1 bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomCategory(false);
                              setCategoryName("Anéis");
                            }}
                            className="px-2.5 text-[11px] font-semibold text-stone-500 hover:text-stone-900 border border-stone-300 rounded cursor-pointer"
                          >
                            Voltar
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Preço (com máscara monetária R$ 0,00) */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Preço (R$) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-semibold text-stone-400">R$</span>
                        <input 
                          type="text"
                          inputMode="numeric"
                          required
                          placeholder="0,00"
                          value={price}
                          onChange={(e) => setPrice(formatBRLMask(e.target.value))}
                          className="w-full bg-white border border-stone-300 pl-9 pr-3 py-2.5 rounded text-xs font-medium focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Quantidade em Estoque (somente inteiros) */}
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-355 flex items-center gap-1">
                        <Hash className="h-3.5 w-3.5 text-brand-gold" /> Quantidade Inicial em Estoque <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text"
                        inputMode="numeric"
                        required
                        placeholder="Ex: 10"
                        value={stock}
                        onChange={(e) => setStock(maskInteger(e.target.value))}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                    </div>

                  </div>

                  {/* Peso e Dimensões para Cálculo de Frete (SuperFrete & Melhor Envio) */}
                  <div className="rounded-lg border border-stone-200/80 dark:border-stone-800 bg-[#faf7f2] dark:bg-stone-950/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block">
                          Peso e Dimensões da Embalagem
                        </span>
                        <span className="text-[10px] text-stone-500">
                          Usado na cotação real de Mini Envios, PAC e SEDEX no checkout.
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setWeightGrams("50");
                            setHeightCm("3");
                            setWidthCm("12");
                            setLengthCm("16");
                          }}
                          className="rounded border border-brand-gold/40 bg-white px-2 py-1 text-[10px] font-semibold text-stone-700 hover:border-brand-gold hover:text-brand-gold transition-colors cursor-pointer"
                        >
                          Caixinha Mini Envios (50g)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWeightGrams("200");
                            setHeightCm("4");
                            setWidthCm("15");
                            setLengthCm("20");
                          }}
                          className="rounded border border-stone-300 bg-white px-2 py-1 text-[10px] font-semibold text-stone-600 hover:border-brand-gold hover:text-brand-gold transition-colors cursor-pointer"
                        >
                          Caixa Média (200g)
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-stone-700 block">
                          Peso (g) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            placeholder="50"
                            value={weightGrams}
                            onChange={(e) => setWeightGrams(maskInteger(e.target.value))}
                            className="w-full bg-white border border-stone-300 pl-3 pr-7 py-2 rounded text-xs focus:outline-none focus:border-brand-gold"
                          />
                          <span className="absolute right-2.5 top-2 text-[11px] text-stone-400">g</span>
                        </div>
                        <span className="text-[10px] text-stone-400 block">
                          = {((parseInt(weightGrams, 10) || 0) / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kg
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-stone-700 block">
                          Altura (cm) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            placeholder="3"
                            value={heightCm}
                            onChange={(e) => setHeightCm(maskDecimal(e.target.value))}
                            className="w-full bg-white border border-stone-300 pl-3 pr-8 py-2 rounded text-xs focus:outline-none focus:border-brand-gold"
                          />
                          <span className="absolute right-2.5 top-2 text-[11px] text-stone-400">cm</span>
                        </div>
                        <span className="text-[10px] text-stone-400 block">Mín. 1 cm</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-stone-700 block">
                          Largura (cm) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            placeholder="12"
                            value={widthCm}
                            onChange={(e) => setWidthCm(maskDecimal(e.target.value))}
                            className="w-full bg-white border border-stone-300 pl-3 pr-8 py-2 rounded text-xs focus:outline-none focus:border-brand-gold"
                          />
                          <span className="absolute right-2.5 top-2 text-[11px] text-stone-400">cm</span>
                        </div>
                        <span className="text-[10px] text-stone-400 block">Mín. 10 cm</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-stone-700 block">
                          Comprimento (cm) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            placeholder="16"
                            value={lengthCm}
                            onChange={(e) => setLengthCm(maskDecimal(e.target.value))}
                            className="w-full bg-white border border-stone-300 pl-3 pr-8 py-2 rounded text-xs focus:outline-none focus:border-brand-gold"
                          />
                          <span className="absolute right-2.5 top-2 text-[11px] text-stone-400">cm</span>
                        </div>
                        <span className="text-[10px] text-stone-400 block">Mín. 15 cm</span>
                      </div>
                    </div>

                    {(() => {
                      const w = parseInt(weightGrams, 10) || 0;
                      const h = parseDecimal(heightCm, 0);
                      const wd = parseDecimal(widthCm, 0);
                      const l = parseDecimal(lengthCm, 0);
                      const isMiniEnvios = w <= 300 && h <= 4 && wd <= 16 && l <= 24;
                      return (
                        <p className={`text-[10px] font-medium ${isMiniEnvios ? "text-emerald-700" : "text-amber-700"}`}>
                          {isMiniEnvios
                            ? "✓ Dentro do padrão Correios Mini Envios (até 300g e 4×16×24cm) — frete mais econômico ativo!"
                            : "ℹ Acima do limite do Mini Envios (300g ou 4×16×24cm) — será cotado via PAC e SEDEX."}
                        </p>
                      );
                    })()}
                  </div>

                  {/* Variantes (Tamanhos / Banhos — Opcional) */}
                  <div className="rounded-lg border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block">
                          Variantes da Peça (opcional)
                        </span>
                        <span className="text-[10px] text-stone-500">
                          Ex.: Tamanho (14, 16, 18), Comprimento (45 cm, 50 cm) ou Banho (Ouro 18k, Prata 925)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProductVariants((prev) => [
                            ...prev,
                            { name: "Tamanho", value: "", priceAdjustment: "" },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 px-2.5 py-1.5 text-[10px] font-bold hover:bg-brand-gold hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Adicionar
                      </button>
                    </div>

                    {productVariants.length > 0 && (
                      <div className="space-y-2">
                        {productVariants.map((variant, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              placeholder="Tipo (ex: Tamanho)"
                              value={variant.name}
                              onChange={(e) =>
                                setProductVariants((prev) =>
                                  prev.map((v, i) => (i === idx ? { ...v, name: e.target.value } : v))
                                )
                              }
                              className="col-span-4 bg-white border border-stone-300 px-2.5 py-1.5 rounded text-xs dark:bg-stone-900 dark:border-stone-700 dark:text-white"
                            />
                            <input
                              type="text"
                              placeholder="Valor (ex: Aro 16)"
                              value={variant.value}
                              onChange={(e) =>
                                setProductVariants((prev) =>
                                  prev.map((v, i) => (i === idx ? { ...v, value: e.target.value } : v))
                                )
                              }
                              className="col-span-4 bg-white border border-stone-300 px-2.5 py-1.5 rounded text-xs dark:bg-stone-900 dark:border-stone-700 dark:text-white"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="+ R$ 0,00"
                              value={variant.priceAdjustment}
                              onChange={(e) =>
                                setProductVariants((prev) =>
                                  prev.map((v, i) =>
                                    i === idx ? { ...v, priceAdjustment: formatBRLMask(e.target.value) } : v
                                  )
                                )
                              }
                              className="col-span-3 bg-white border border-stone-300 px-2.5 py-1.5 rounded text-xs dark:bg-stone-900 dark:border-stone-700 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setProductVariants((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="col-span-1 flex justify-center text-stone-400 hover:text-red-500 cursor-pointer"
                              title="Remover variante"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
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

            {/* Listagem de Produtos Existentes — Separada por Categoria */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-850 dark:bg-stone-900/40 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-gold" /> Acervo Cadastrado ({productsList.length} peças)
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Buscar por nome ou SKU..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    className="w-full sm:w-64 bg-stone-50 border border-stone-300 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-brand-gold"
                  />
                  <button
                    type="button"
                    onClick={fetchProducts}
                    className="shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-brand-gold hover:text-brand-gold transition-colors cursor-pointer"
                  >
                    Atualizar
                  </button>
                </div>
              </div>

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
              ) : (() => {
                const groupedMap: Record<string, Product[]> = {};
                const q = inventorySearch.trim().toLowerCase();
                for (const prod of productsList) {
                  if (
                    q &&
                    !prod.name.toLowerCase().includes(q) &&
                    !prod.sku.toLowerCase().includes(q)
                  ) {
                    continue;
                  }
                  const catName = prod.category?.name || "Sem categoria";
                  if (!groupedMap[catName]) groupedMap[catName] = [];
                  groupedMap[catName].push(prod);
                }

                const allCategoryNames = Array.from(
                  new Set(productsList.map((p) => p.category?.name || "Sem categoria"))
                ).sort((a, b) => a.localeCompare(b, "pt-BR"));

                const visibleEntries = Object.entries(groupedMap)
                  .filter(
                    ([catName]) =>
                      inventoryCategoryFilter === "TODAS" ||
                      catName === inventoryCategoryFilter
                  )
                  .sort(([a], [b]) => a.localeCompare(b, "pt-BR"));

                return (
                  <div className="space-y-6">
                    {/* Abas / Pílulas de filtro rápido por Categoria */}
                    <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-stone-100">
                      <button
                        type="button"
                        onClick={() => setInventoryCategoryFilter("TODAS")}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          inventoryCategoryFilter === "TODAS"
                            ? "bg-stone-950 text-white"
                            : "bg-stone-100 text-stone-700 hover:bg-brand-gold/15"
                        }`}
                      >
                        Todas ({productsList.length})
                      </button>
                      {allCategoryNames.map((catName) => {
                        const count = productsList.filter(
                          (p) => (p.category?.name || "Sem categoria") === catName
                        ).length;
                        return (
                          <button
                            key={catName}
                            type="button"
                            onClick={() => setInventoryCategoryFilter(catName)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              inventoryCategoryFilter === catName
                                ? "bg-stone-950 text-white"
                                : "bg-stone-100 text-stone-700 hover:bg-brand-gold/15"
                            }`}
                          >
                            {catName} ({count})
                          </button>
                        );
                      })}
                    </div>

                    {visibleEntries.length === 0 ? (
                      <div className="text-center py-12 text-stone-400 text-xs">
                        Nenhuma peça encontrada com esse filtro.
                      </div>
                    ) : (
                      visibleEntries.map(([catName, catProducts]) => (
                        <div
                          key={catName}
                          className="rounded-xl border border-stone-200/80 overflow-hidden"
                        >
                          <div className="bg-[#f3efe9] px-4 py-2.5 flex items-center justify-between border-b border-stone-200/70">
                            <span className="text-xs font-bold uppercase tracking-wider text-stone-900">
                              {catName}
                            </span>
                            <span className="text-[11px] font-semibold text-stone-500">
                              {catProducts.length}{" "}
                              {catProducts.length === 1 ? "peça" : "peças"}
                            </span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-stone-200 text-[10px] uppercase font-bold text-stone-500 tracking-wider bg-stone-50/50">
                                  <th className="py-2.5 px-4">Capa</th>
                                  <th className="py-2.5 px-4">Nome</th>
                                  <th className="py-2.5 px-4">SKU</th>
                                  <th className="py-2.5 px-4 text-center">Galeria</th>
                                  <th className="py-2.5 px-4 text-right">Preço</th>
                                  <th className="py-2.5 px-4 text-center">Estoque</th>
                                  <th className="py-2.5 px-4 text-center">Ações</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-stone-100 text-xs">
                                {catProducts.map((prod) => (
                                  <tr key={prod.id} className="hover:bg-stone-50/70">
                                    <td className="py-2.5 px-4">
                                      <div className="relative h-11 w-11 rounded overflow-hidden bg-stone-100 border border-stone-200">
                                        {prod.images?.[0]?.url ? (
                                          <Image
                                            src={prod.images[0].url}
                                            alt={prod.name}
                                            fill
                                            sizes="44px"
                                            className="object-cover"
                                          />
                                        ) : (
                                          <Package className="h-5 w-5 text-stone-400 m-3" />
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-4 font-semibold text-stone-950 max-w-md">
                                      {prod.name}
                                    </td>
                                    <td className="py-2.5 px-4 font-mono text-[10px] text-stone-500">
                                      {prod.sku}
                                    </td>
                                    <td className="py-2.5 px-4 text-stone-500 text-center font-medium">
                                      <div className="flex flex-col items-center gap-1">
                                        <span>{prod.images ? prod.images.length : 0} fotos</span>
                                        {prod.videoUrl && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-gold/15 text-brand-gold px-2 py-0.5 text-[9px] font-bold uppercase">
                                            <Video className="h-2.5 w-2.5" /> + Vídeo
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-bold text-stone-950 whitespace-nowrap">
                                      R$ {prod.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="py-2.5 px-4 text-center">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                                          prod.stock > 2
                                            ? "text-emerald-600 bg-emerald-500/10"
                                            : prod.stock > 0
                                            ? "text-amber-600 bg-amber-500/10"
                                            : "text-red-600 bg-red-500/10"
                                        }`}
                                      >
                                        {prod.stock} un
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => startEditingProduct(prod)}
                                        className="p-1.5 border border-stone-200 hover:border-brand-gold hover:text-brand-gold rounded-full transition-colors cursor-pointer text-stone-500 mr-1.5"
                                        title="Editar Semijoia"
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProduct(prod.id)}
                                        className="p-1.5 border border-stone-200 hover:border-red-500 hover:text-red-500 rounded-full transition-colors cursor-pointer text-stone-500"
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
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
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
                      Foto do Banner {bannerVideoUrl ? "(Capa / Opcional com vídeo)" : <span className="text-red-500">*</span>}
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

                  {/* Vídeo do Banner (Opcional) */}
                  <div className="space-y-2.5 border-t border-stone-100 pt-4 dark:border-stone-850">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350 flex items-center gap-1.5">
                        <Video className="h-3.5 w-3.5 text-brand-gold" /> Vídeo do Banner (Opcional)
                      </label>
                      {bannerVideoUrl && (
                        <button
                          type="button"
                          onClick={() => setBannerVideoUrl("")}
                          className="text-[10px] font-semibold text-red-500 hover:underline cursor-pointer"
                        >
                          Remover vídeo
                        </button>
                      )}
                    </div>

                    {bannerVideoUrl ? (
                      <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-stone-200 bg-black">
                        <MediaVideo url={bannerVideoUrl} poster={bannerImage || undefined} mode="banner" title="Prévia do banner em vídeo" />
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 border-2 border-dashed border-stone-250 rounded-lg p-3 bg-stone-50/70 hover:border-brand-gold/60 transition-colors cursor-pointer text-xs font-semibold text-stone-700">
                        {isUploadingBannerVideo ? (
                          <>
                            <div className="h-4 w-4 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                            Enviando vídeo do banner...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 text-brand-gold" />
                            Enviar vídeo (.mp4, .webm, .mov — até 50MB)
                          </>
                        )}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          disabled={isUploadingBannerVideo}
                          onChange={(e) => handleVideoUpload(e, "banner")}
                          className="hidden"
                        />
                      </label>
                    )}

                    <input
                      type="text"
                      placeholder="Ou cole o link do vídeo (MP4, YouTube ou Vimeo)"
                      value={bannerVideoUrl}
                      onChange={(e) => {
                        setBannerVideoError(null);
                        setBannerVideoUrl(e.target.value);
                      }}
                      className="w-full bg-white border border-stone-300 px-3 py-2 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                    />
                    {bannerVideoError && (
                      <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
                        {bannerVideoError}
                      </p>
                    )}
                    <p className="text-[10px] text-stone-500">
                      Se informar vídeo, ele toca automaticamente em loop suave no Hero (a foto acima serve de capa enquanto carrega).
                    </p>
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
                  <div className="pt-2 border-t border-stone-100 dark:border-stone-850 flex justify-end gap-2">
                    {editingBannerId && (
                      <button
                        type="button"
                        onClick={cancelEditingBanner}
                        className="inline-flex h-11 items-center justify-center rounded border border-stone-300 dark:border-stone-700 px-4 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:border-stone-500 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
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
                      ) : editingBannerId ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Salvar Alterações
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
                        Cadastre ao menos um banner (foto ou vídeo) ao lado para exibir no topo da loja.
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
                            <div className="relative h-14 w-28 flex-shrink-0 overflow-hidden rounded bg-stone-900 border border-stone-250/50 flex items-center justify-center">
                              {banner.imageUrl ? (
                                <Image 
                                  src={banner.imageUrl} 
                                  alt={banner.title} 
                                  fill 
                                  className="object-cover" 
                                />
                              ) : (
                                <Video className="h-5 w-5 text-brand-gold" />
                              )}
                              {banner.videoUrl && (
                                <span className="absolute bottom-1 right-1 z-10 inline-flex items-center gap-0.5 rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-bold uppercase text-white">
                                  <Video className="h-2.5 w-2.5 text-brand-gold" /> Vídeo
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-semibold text-stone-900 dark:text-white truncate">{banner.title}</h4>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                    banner.isActive
                                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                      : "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                                  }`}
                                >
                                  {banner.isActive ? "Ativo" : "Pausado"}
                                </span>
                              </div>
                              <p className="text-[10px] text-stone-450 truncate mt-0.5">{banner.subtitle || "Sem subtítulo"}</p>
                              <span className="inline-flex items-center gap-1 text-[9px] text-brand-gold mt-1.5 font-bold">
                                <LinkIcon className="h-2.5 w-2.5" /> {banner.linkUrl}
                              </span>
                            </div>
                          </div>

                          {/* Ações: Pausar/Ativar, Editar, Excluir */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleBannerActive(banner)}
                              className={`p-2 border border-stone-200 rounded-full dark:border-stone-800 transition-colors cursor-pointer ${
                                banner.isActive
                                  ? "text-emerald-600 hover:border-amber-500 hover:text-amber-500"
                                  : "text-stone-400 hover:border-emerald-500 hover:text-emerald-500"
                              }`}
                              title={banner.isActive ? "Pausar Banner" : "Ativar Banner"}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditBanner(banner)}
                              className="p-2 border border-stone-200 hover:border-brand-gold hover:text-brand-gold rounded-full dark:border-stone-800 transition-colors cursor-pointer text-stone-400"
                              title="Editar Banner"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBanner(banner.id)}
                              className="p-2 border border-stone-200 hover:border-red-500 hover:text-red-500 rounded-full dark:border-stone-800 transition-colors cursor-pointer text-stone-400"
                              title="Remover Banner"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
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

                  {/* Seção 5: Rodapé & Verificação Meta Ads */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">5. Rodapé &amp; Anúncios Pagos (Meta Ads)</h4>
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
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-stone-350">
                        Verificação de Domínio Meta (<code className="text-[11px] font-mono">facebook-domain-verification</code>)
                      </label>
                      <input 
                        type="text" 
                        placeholder="Cole apenas o código da meta tag (ex: a1b2c3d4e5f6...)"
                        value={metaDomainVerification}
                        onChange={(e) => setMetaDomainVerification(e.target.value)}
                        className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs font-mono focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                      />
                      <span className="text-[10px] text-stone-400 block">
                        No Meta Business Suite → Segurança da Marca → Domínios → Verificar via Meta Tag, copie apenas o valor de <code>content=&quot;...&quot;</code> e cole aqui.
                      </span>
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

        {activeTab === "dashboard" && (
          <AdminDashboardTab onNavigateTab={(tab) => setActiveTab(tab)} />
        )}
        {activeTab === "analytics" && <AdminAnalyticsTab />}
        {activeTab === "ai_studio" && <AdminAiStudioTab />}
        {activeTab === "categories" && (
          <AdminCategoriesTab
            onCategoriesChanged={() => {
              fetchCategories();
              fetchProducts();
            }}
          />
        )}
        {activeTab === "coupons" && <AdminCouponsTab />}
        {activeTab === "orders" && <AdminOrdersTab />}
        {activeTab === "customers" && <AdminCustomersTab />}
        {activeTab === "reviews" && <AdminReviewsTab />}
        {activeTab === "admins" && <AdminUsersTab />}

      </main>
      </div>
    </div>
  );
}
