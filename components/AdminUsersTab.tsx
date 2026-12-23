"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  UserPlus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  User,
  Lock,
  RefreshCw,
} from "lucide-react";

interface AdminUserRecord {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$!&*";
  const all = upper + lower + digits + symbols;
  let pwd =
    upper[Math.floor(Math.random() * upper.length)] +
    lower[Math.floor(Math.random() * lower.length)] +
    digits[Math.floor(Math.random() * digits.length)] +
    symbols[Math.floor(Math.random() * symbols.length)];
  for (let i = 0; i < 8; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }
  return pwd
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

export default function AdminUsersTab() {
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [envAdminEmail, setEnvAdminEmail] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadAdmins = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/admins", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Não foi possível carregar os administradores.");
      }
      const data = await res.json();
      setAdmins(Array.isArray(data.admins) ? data.admins : []);
      setEnvAdminEmail(data.envAdminEmail || null);
      setCurrentUserEmail(data.currentUserEmail || "");
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Erro ao carregar administradores.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
  };

  const handleStartEdit = (admin: AdminUserRecord) => {
    setEditingId(admin.id);
    setName(admin.name || "");
    setEmail(admin.email);
    setPassword("");
    setShowPassword(false);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: "error", text: "Informe o nome completo (mínimo 2 caracteres)." });
      return;
    }

    if (!email.trim()) {
      setFeedback({ type: "error", text: "Informe o e-mail de acesso." });
      return;
    }

    if (!editingId && password.length < 8) {
      setFeedback({ type: "error", text: "A senha deve ter pelo menos 8 caracteres." });
      return;
    }

    if (editingId && password && password.length < 8) {
      setFeedback({ type: "error", text: "A nova senha deve ter pelo menos 8 caracteres." });
      return;
    }

    setIsSaving(true);
    try {
      const method = editingId ? "PATCH" : "POST";
      const payload = editingId
        ? {
            id: editingId,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            ...(password ? { password } : {}),
          }
        : {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          };

      const res = await fetch("/api/admin/admins", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar administrador.");
      }

      setFeedback({
        type: "success",
        text: data.message || "Administrador salvo com sucesso!",
      });
      resetForm();
      await loadAdmins();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Erro ao salvar administrador.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (admin: AdminUserRecord) => {
    if (
      !confirm(
        `Tem certeza que deseja remover o acesso administrativo de ${admin.name || admin.email} (${admin.email})?`
      )
    ) {
      return;
    }

    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/admins?id=${encodeURIComponent(admin.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao remover administrador.");
      }
      setFeedback({
        type: "success",
        text: data.message || "Acesso administrativo removido com sucesso!",
      });
      if (editingId === admin.id) {
        resetForm();
      }
      await loadAdmins();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Erro ao remover administrador.",
      });
    }
  };

  const totalAdmins = admins.length + (envAdminEmail ? 1 : 0);

  return (
    <div className="space-y-8">
      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-start gap-3 rounded-xl p-4 text-xs border ${
            feedback.type === "success"
              ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
              : "bg-red-500/10 text-red-700 border-red-500/25"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 font-medium">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-stone-400 hover:text-stone-700 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Formulário de Cadastro / Edição */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#e5dfd5] bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-brand-gold" />
                <h3 className="text-base font-semibold text-stone-900">
                  {editingId ? "Editar Administrador" : "Novo Administrador"}
                </h3>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancelar
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-stone-400" /> Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Maria Clara (Gestão de Pedidos)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-stone-400" /> E-mail de Acesso *
                </label>
                <input
                  type="email"
                  required
                  placeholder="colaboradora@femmijoias.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-stone-400" />{" "}
                    {editingId ? "Nova Senha (opcional)" : "Senha de Acesso *"}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generateStrongPassword());
                      setShowPassword(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-gold-dark hover:underline cursor-pointer"
                  >
                    <KeyRound className="h-3 w-3" /> Gerar senha forte
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={!editingId}
                    minLength={8}
                    placeholder={
                      editingId
                        ? "Deixe em branco para manter a senha atual"
                        : "Mínimo 8 caracteres"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white pl-3.5 pr-10 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-stone-400">
                  A senha é armazenada criptografada (bcrypt). Anote ou envie por canal seguro à pessoa cadastrada.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full h-11 rounded-lg bg-stone-950 text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-gold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Salvando...
                  </>
                ) : editingId ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Salvar Alterações
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" /> Cadastrar Administrador
                  </>
                )}
              </button>
            </form>

            {/* Orientação de acesso */}
            <div className="rounded-lg bg-[#faf7f2] border border-[#e5dfd5] p-3.5 text-[11px] text-stone-600 space-y-1">
              <p className="font-semibold text-stone-800">Como os novos administradores acessam?</p>
              <p>
                Basta acessar <span className="font-mono text-stone-800">femmijoias.com.br/login</span> com o e-mail e a senha cadastrados acima. O sistema redireciona automaticamente para o painel administrativo.
              </p>
            </div>
          </div>
        </div>

        {/* Lista de Administradores */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[#e5dfd5] bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-gold" />
                <h3 className="text-base font-semibold text-stone-900">
                  Equipe Administrativa ({totalAdmins})
                </h3>
              </div>
              <button
                type="button"
                onClick={loadAdmins}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-semibold text-stone-600 hover:border-brand-gold hover:text-stone-900 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Atualizar
              </button>
            </div>

            {isLoading ? (
              <div className="py-12 text-center text-xs text-stone-400">
                Carregando equipe administrativa...
              </div>
            ) : (
              <div className="space-y-3">
                {/* Admin Master via Variável de Ambiente */}
                {envAdminEmail && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-brand-gold/40 bg-[#faf7f2] p-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-stone-900">
                          Administrador Master
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold-dark text-[10px] font-bold uppercase tracking-wider">
                          Master • Vercel
                        </span>
                        {currentUserEmail === envAdminEmail && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            Você
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 truncate">{envAdminEmail}</p>
                      <p className="text-[11px] text-stone-400">
                        Configurado nas variáveis de ambiente do servidor (protegido contra exclusão).
                      </p>
                    </div>
                  </div>
                )}

                {/* Administradores cadastrados no banco */}
                {admins.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-200 p-8 text-center space-y-1.5">
                    <p className="text-xs font-semibold text-stone-700">
                      Nenhum administrador adicional cadastrado ainda
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Use o formulário ao lado para adicionar outras pessoas da equipe FEMMI.
                    </p>
                  </div>
                ) : (
                  admins.map((admin) => {
                    const isSelf =
                      currentUserEmail &&
                      admin.email.toLowerCase() === currentUserEmail.toLowerCase();

                    return (
                      <div
                        key={admin.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-white p-4 hover:border-brand-gold/40 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-stone-900">
                              {admin.name || "Administrador"}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-bold uppercase tracking-wider">
                              Admin
                            </span>
                            {isSelf && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                Você
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 truncate">{admin.email}</p>
                          <p className="text-[10px] text-stone-400">
                            Cadastrado em{" "}
                            {new Date(admin.createdAt).toLocaleDateString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(admin)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-semibold text-stone-700 hover:border-brand-gold hover:text-stone-950 transition-colors cursor-pointer"
                            title="Editar dados ou redefinir senha"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Editar / Senha
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(isSelf)}
                            onClick={() => handleDelete(admin)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            title={
                              isSelf
                                ? "Você não pode remover o seu próprio acesso"
                                : "Remover acesso administrativo"
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
