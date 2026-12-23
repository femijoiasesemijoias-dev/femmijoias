"use client";

import React, { useState, useEffect } from "react";
import {
  FolderTree,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sparkles,
  Package,
} from "lucide-react";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count?: {
    products: number;
  };
  createdAt: string;
}

interface AdminCategoriesTabProps {
  onCategoriesChanged?: () => void;
}

const FEMMI_PRESET_CATEGORIES = [
  { name: "Anéis", description: "Anéis solitários, aparadores e falange em Prata 925 e Banho Ouro 18k." },
  { name: "Colares", description: "Colares, gargantilhas, chokers e escapulários femininos." },
  { name: "Brincos", description: "Argolas, brincos ear cuff, pontos de luz e modelos festa." },
  { name: "Pulseiras", description: "Pulseiras delicadas, rivieras e braceletes para compor seu mix." },
  { name: "Conjuntos", description: "Combinações prontas de colar e brinco para presentear." },
  { name: "Tornozeleiras", description: "Tornozeleiras delicadas em Prata 925 e banho hipoalergênico." },
  { name: "Pingentes", description: "Pingentes religiosos, pontos de luz e amuletos exclusivos." },
];

function previewSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export default function AdminCategoriesTab({ onCategoriesChanged }: AdminCategoriesTabProps) {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSeedingPresets, setIsSeedingPresets] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadCategories = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Erro ao carregar categorias:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
  };

  const handleStartEdit = (cat: CategoryRecord) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description || "");
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback({ type: "error", text: "Informe o nome da categoria." });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const method = editingId ? "PATCH" : "POST";
      const payload = editingId
        ? { id: editingId, name: name.trim(), description: description.trim() || null }
        : { name: name.trim(), description: description.trim() || null };

      const res = await fetch("/api/admin/categories", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar categoria.");
      }

      setFeedback({
        type: "success",
        text: editingId
          ? `Categoria "${data.category.name}" atualizada com sucesso!`
          : `Categoria "${data.category.name}" cadastrada com sucesso!`,
      });
      resetForm();
      await loadCategories();
      onCategoriesChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Erro ao salvar categoria." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryRecord) => {
    const productCount = cat._count?.products ?? 0;
    if (productCount > 0) {
      setFeedback({
        type: "error",
        text: `A categoria "${cat.name}" possui ${productCount} produto(s). Mova esses produtos para outra categoria antes de excluir.`,
      });
      return;
    }

    if (!confirm(`Deseja realmente excluir a categoria "${cat.name}"?`)) return;

    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/categories?id=${cat.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao excluir categoria.");
      }

      setFeedback({ type: "success", text: `Categoria "${cat.name}" excluída com sucesso!` });
      if (editingId === cat.id) resetForm();
      await loadCategories();
      onCategoriesChanged?.();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Erro ao excluir categoria." });
    }
  };

  const handleCreatePresets = async () => {
    setIsSeedingPresets(true);
    setFeedback(null);
    let createdCount = 0;

    try {
      const existingSlugs = new Set(categories.map((c) => c.slug));
      for (const preset of FEMMI_PRESET_CATEGORIES) {
        if (existingSlugs.has(previewSlug(preset.name))) continue;
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(preset),
        });
        if (res.ok) createdCount++;
      }

      setFeedback({
        type: "success",
        text:
          createdCount > 0
            ? `${createdCount} categoria(s) padrão da FEMMI adicionada(s) com sucesso!`
            : "Todas as categorias padrão da FEMMI já estão cadastradas.",
      });
      await loadCategories();
      onCategoriesChanged?.();
    } catch {
      setFeedback({ type: "error", text: "Erro ao criar categorias padrão." });
    } finally {
      setIsSeedingPresets(false);
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          className={`flex items-start gap-3 rounded-lg p-4 text-sm border ${
            feedback.type === "success"
              ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
              : "bg-red-500/10 text-red-600 border-red-500/25"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Formulário Criar / Editar */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="text-base font-semibold text-stone-950 flex items-center gap-2">
                <FolderTree className="h-4 w-4 text-brand-gold" />
                {editingId ? "Editar Categoria" : "Nova Categoria"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-red-500 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" /> Cancelar
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 block">
                Nome da Categoria <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Anéis, Colares, Brincos, Conjuntos..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold"
              />
              {name.trim() && (
                <p className="text-[10px] text-stone-400">
                  Slug automático: <span className="font-mono text-stone-600">{previewSlug(name)}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 block">
                Descrição (opcional)
              </label>
              <textarea
                rows={3}
                placeholder="Breve descrição da coleção para SEO e organização interna..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold resize-none"
              />
            </div>

            <div className="flex flex-col gap-2.5 pt-2 border-t border-stone-100">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full inline-flex h-11 items-center justify-center rounded bg-stone-950 text-xs font-bold text-white hover:bg-brand-gold transition-colors gap-1.5 disabled:opacity-50 cursor-pointer"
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
                    <Plus className="h-4 w-4" /> Cadastrar Categoria
                  </>
                )}
              </button>

              {!editingId && (
                <button
                  type="button"
                  disabled={isSeedingPresets}
                  onClick={handleCreatePresets}
                  className="w-full inline-flex h-10 items-center justify-center rounded border border-brand-gold/50 bg-[#faf7f2] text-xs font-semibold text-stone-800 hover:bg-brand-gold/10 transition-colors gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
                  {isSeedingPresets
                    ? "Adicionando categorias padrão..."
                    : "Preencher categorias padrão FEMMI"}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Listagem de Categorias */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-stone-950 flex items-center gap-2">
                <FolderTree className="h-4 w-4 text-brand-gold" />
                Categorias Cadastradas ({categories.length})
              </h3>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-stone-400 space-y-2">
                <div className="h-6 w-6 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
                <span className="text-xs">Carregando categorias...</span>
              </div>
            ) : categories.length === 0 ? (
              <div className="text-center py-14 border-2 border-dashed border-stone-200 rounded-lg space-y-2">
                <FolderTree className="h-10 w-10 stroke-[1.2] mx-auto text-stone-300" />
                <p className="text-sm font-semibold text-stone-600">
                  Nenhuma categoria cadastrada ainda.
                </p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Cadastre manualmente ao lado ou clique em &ldquo;Preencher categorias padrão FEMMI&rdquo;.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {categories.map((cat) => {
                  const count = cat._count?.products ?? 0;
                  return (
                    <div
                      key={cat.id}
                      className="py-3.5 flex items-center justify-between gap-4 hover:bg-stone-50/70 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-stone-900">{cat.name}</span>
                          <span className="text-[10px] font-mono text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded">
                            /{cat.slug}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-gold/15 text-stone-800">
                            <Package className="h-3 w-3 text-brand-gold" />
                            {count} {count === 1 ? "produto" : "produtos"}
                          </span>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-stone-500 mt-1 line-clamp-1">{cat.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          className="p-2 rounded-full border border-stone-200 text-stone-500 hover:border-brand-gold hover:text-brand-gold transition-colors cursor-pointer"
                          title="Editar categoria"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={count > 0}
                          className={`p-2 rounded-full border transition-colors ${
                            count > 0
                              ? "border-stone-100 text-stone-300 cursor-not-allowed"
                              : "border-stone-200 text-stone-500 hover:border-red-500 hover:text-red-500 cursor-pointer"
                          }`}
                          title={
                            count > 0
                              ? `Possui ${count} produto(s) vinculado(s) — remova ou mova os produtos primeiro`
                              : "Excluir categoria"
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
