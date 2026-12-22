"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession, signIn, signOut } from "next-auth/react";
import {
  User,
  Package,
  LogOut,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Truck,
  Clock,
  XCircle,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: {
    id: string;
    name: string;
    sku: string;
    images: { url: string }[];
  };
}

interface AccountOrder {
  id: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  totalAmount: number;
  shippingPrice: number;
  shippingService?: string | null;
  trackingCode?: string | null;
  paymentMethod?: string | null;
  couponCode?: string | null;
  createdAt: string;
  items: OrderItem[];
}

const STATUS_MAP: Record<
  AccountOrder["status"],
  { label: string; step: number; badgeClass: string }
> = {
  PENDING: {
    label: "Aguardando Pagamento",
    step: 1,
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  PAID: {
    label: "Pagamento Confirmado • Em Preparo",
    step: 2,
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
  },
  SHIPPED: {
    label: "Enviado • Em Trânsito",
    step: 3,
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
  },
  DELIVERED: {
    label: "Entregue com Sucesso",
    step: 4,
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  CANCELLED: {
    label: "Cancelado",
    step: 0,
    badgeClass: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
  },
};

export default function MinhaContaPage() {
  const { data: session, status } = useSession();

  // Auth form states
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // Orders states
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      setLoadingOrders(true);
      fetch("/api/account/orders")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.orders) setOrders(data.orders);
        })
        .catch(() => {})
        .finally(() => setLoadingOrders(false));
    }
  }, [status]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });
      if (res?.error) {
        setAuthError("E-mail ou senha incorretos. Tente novamente.");
      }
    } catch {
      setAuthError("Erro ao conectar. Tente novamente.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Erro ao criar conta.");
        setAuthLoading(false);
        return;
      }

      // Login automático após cadastro
      await signIn("credentials", {
        redirect: false,
        email,
        password,
      });
    } catch {
      setAuthError("Erro ao criar conta. Tente novamente.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopyTracking = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTracking(code);
      setTimeout(() => setCopiedTracking(null), 2000);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#fbf8f3] dark:bg-[#0f0e0d] text-[#1f1b18] dark:text-stone-100">
      {/* Header compacto */}
      <header className="sticky top-0 z-40 border-b border-stone-200/70 dark:border-stone-800/70 bg-[#fbf8f3]/90 dark:bg-[#0f0e0d]/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-brand-gold dark:text-stone-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar à Loja
          </Link>
          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white"
          >
            FEMMI
          </Link>
          {status === "authenticated" ? (
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-red-600 dark:text-stone-300 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          ) : (
            <Link
              href="/rastrear-pedido"
              className="text-xs font-semibold text-brand-gold hover:underline"
            >
              Rastrear Pedido
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        {status === "loading" ? (
          <div className="py-24 flex flex-col items-center justify-center text-stone-400 gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-brand-gold" />
            <span className="text-xs">Carregando sua conta FEMMI...</span>
          </div>
        ) : status !== "authenticated" ? (
          /* Tela de Login / Cadastro Acolhedora */
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold mb-3">
                <Sparkles className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-3xl font-light text-stone-950 dark:text-white">
                Minha Conta <span className="italic font-semibold text-brand-gold">FEMMI</span>
              </h1>
              <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                Acompanhe seus pedidos, código de rastreio e histórico de compras em um só lugar.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/70 p-6 sm:p-8 shadow-sm">
              {/* Abas Entrar / Criar Conta */}
              <div className="grid grid-cols-2 rounded-lg bg-stone-100 dark:bg-stone-950 p-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError("");
                  }}
                  className={`py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    authTab === "login"
                      ? "bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs"
                      : "text-stone-500 hover:text-stone-800 dark:text-stone-400"
                  }`}
                >
                  Já tenho conta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setAuthError("");
                  }}
                  className={`py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    authTab === "register"
                      ? "bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-xs"
                      : "text-stone-500 hover:text-stone-800 dark:text-stone-400"
                  }`}
                >
                  Criar conta
                </button>
              </div>

              {authError && (
                <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3 text-xs text-red-700 dark:text-red-400">
                  {authError}
                </div>
              )}

              <form
                onSubmit={authTab === "login" ? handleLogin : handleRegister}
                className="space-y-4"
              >
                {authTab === "register" && (
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                      Nome Completo
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                      <input
                        type="text"
                        required
                        placeholder="Como gostaria de ser chamada?"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-9 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                    <input
                      type="email"
                      required
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-9 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder={
                        authTab === "register" ? "Mínimo 6 caracteres" : "••••••••"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-9 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-11 rounded-lg bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold hover:text-white transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {authTab === "login" ? "Entrar na Minha Conta" : "Criar Conta FEMMI"}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-stone-100 dark:border-stone-800 text-center">
                <p className="text-[11px] text-stone-500">
                  Comprou como visitante?{" "}
                  <Link
                    href="/rastrear-pedido"
                    className="font-semibold text-brand-gold hover:underline"
                  >
                    Rastreie seu pedido aqui
                  </Link>{" "}
                  ou crie sua conta com o mesmo e-mail da compra para importar seu histórico automaticamente.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Painel Logado da Cliente */
          <div className="space-y-8">
            <div className="rounded-2xl border border-brand-gold/30 bg-white dark:bg-stone-900/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-brand-gold">
                  Bem-vinda de volta ✨
                </span>
                <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-light text-stone-950 dark:text-white">
                  Olá, <span className="font-semibold">{session.user?.name || "Cliente FEMMI"}</span>
                </h1>
                <p className="text-xs text-stone-500 mt-1">{session.user?.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {session.user?.role === "admin" && (
                  <Link
                    href="/admin"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-gold px-4 text-xs font-bold text-stone-950 hover:opacity-90"
                  >
                    <ShieldCheck className="h-4 w-4" /> Painel Admin
                  </Link>
                )}
                <Link
                  href="/#destaques"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-stone-950 text-white dark:bg-white dark:text-stone-950 px-5 text-xs font-bold hover:bg-brand-gold hover:text-white transition-colors"
                >
                  Explorar Coleção
                </Link>
              </div>
            </div>

            {/* Histórico de Pedidos */}
            <section>
              <div className="flex items-center gap-2 mb-5">
                <Package className="h-5 w-5 text-brand-gold" />
                <h2 className="font-serif text-xl font-semibold text-stone-950 dark:text-white">
                  Meus Pedidos ({orders.length})
                </h2>
              </div>

              {loadingOrders ? (
                <div className="py-12 text-center text-xs text-stone-400">
                  Carregando seu histórico de pedidos...
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 bg-white/70 dark:bg-stone-900/40 p-12 text-center">
                  <Package className="h-10 w-10 text-stone-300 mx-auto mb-3" />
                  <h3 className="font-serif text-lg font-medium text-stone-800 dark:text-stone-200">
                    Você ainda não tem pedidos registrados
                  </h3>
                  <p className="mt-1 text-xs text-stone-500 max-w-sm mx-auto">
                    Explore nossas peças em Prata 925 e Banho Ouro 18k com 5% OFF no PIX e cupom BEMVINDA10.
                  </p>
                  <Link
                    href="/instagram"
                    className="mt-5 inline-flex h-10 items-center rounded-md bg-stone-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-gold transition-colors"
                  >
                    Ver Vitrine Compre o Look
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const info = STATUS_MAP[order.status] || STATUS_MAP.PENDING;
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/60 p-5 sm:p-6 shadow-xs space-y-5"
                      >
                        {/* Cabeçalho do pedido */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-stone-900 dark:text-white">
                                Pedido #{order.id.slice(0, 8).toUpperCase()}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${info.badgeClass}`}
                              >
                                {info.label}
                              </span>
                            </div>
                            <span className="text-[11px] text-stone-500 mt-1 block">
                              Realizado em{" "}
                              {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                                day: "2-digit",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>
                          </div>

                          <div className="text-left sm:text-right">
                            <span className="text-base font-bold text-stone-950 dark:text-white block">
                              R${" "}
                              {order.totalAmount.toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                            <span className="text-[11px] text-stone-500 uppercase">
                              {order.paymentMethod === "card" ? "Cartão de Crédito" : "PIX"}
                              {order.couponCode ? ` • Cupom ${order.couponCode}` : ""}
                            </span>
                          </div>
                        </div>

                        {/* Linha do tempo visual */}
                        {order.status !== "CANCELLED" ? (
                          <div className="grid grid-cols-4 gap-2 text-center text-[10px] sm:text-xs">
                            {[
                              { step: 1, label: "Recebido", Icon: Clock },
                              { step: 2, label: "Pago", Icon: CheckCircle2 },
                              { step: 3, label: "Enviado", Icon: Truck },
                              { step: 4, label: "Entregue", Icon: Sparkles },
                            ].map(({ step, label, Icon }) => {
                              const done = info.step >= step;
                              return (
                                <div key={step} className="flex flex-col items-center gap-1">
                                  <div
                                    className={`h-7 w-7 rounded-full flex items-center justify-center ${
                                      done
                                        ? "bg-brand-gold text-white"
                                        : "bg-stone-100 dark:bg-stone-800 text-stone-400"
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                  </div>
                                  <span
                                    className={
                                      done
                                        ? "font-semibold text-stone-900 dark:text-white"
                                        : "text-stone-400"
                                    }
                                  >
                                    {label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-red-600">
                            <XCircle className="h-4 w-4" /> Este pedido foi cancelado.
                          </div>
                        )}

                        {/* Código de Rastreio */}
                        {order.trackingCode && (
                          <div className="rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <Truck className="h-4 w-4 text-brand-gold" />
                              <span className="text-stone-600 dark:text-stone-400">
                                Código de Rastreio:
                              </span>
                              <strong className="font-mono text-stone-950 dark:text-white">
                                {order.trackingCode}
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyTracking(order.trackingCode!)}
                              className="inline-flex items-center gap-1 text-brand-gold font-semibold hover:underline cursor-pointer"
                            >
                              {copiedTracking === order.trackingCode ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" /> Copiar
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {/* Itens do pedido */}
                        <div className="space-y-2.5">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-3 text-xs"
                            >
                              <div className="relative h-12 w-12 rounded-md overflow-hidden bg-stone-100 shrink-0">
                                <Image
                                  src={item.product.images?.[0]?.url || "/ring_gold.png"}
                                  alt={item.product.name}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link
                                  href={`/produto/${encodeURIComponent(item.product.sku || item.product.id)}`}
                                  className="font-semibold text-stone-900 dark:text-white hover:text-brand-gold truncate block"
                                >
                                  {item.product.name}
                                </Link>
                                <span className="text-stone-500">
                                  Qtd: {item.quantity} × R${" "}
                                  {item.price.toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
