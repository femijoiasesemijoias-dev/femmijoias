"use client";

import React, { useState, useEffect } from "react";
import { Users, Mail, MessageSquare, Download, RefreshCw, Trash2 } from "lucide-react";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  ordersCount: number;
  totalSpent: number;
}

interface LeadRow {
  id: string;
  email: string;
  createdAt: string;
}

interface ContactRow {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export default function AdminCustomersTab() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<"customers" | "leads" | "contacts">("customers");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers");
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
        setLeads(data.newsletterLeads || []);
        setContacts(data.contactMessages || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const deleteItem = async (type: "lead" | "contact", id: string) => {
    if (!confirm("Excluir este registro permanentemente?")) return;
    const res = await fetch(
      `/api/admin/customers?type=${type}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await loadData();
    }
  };

  const exportLeadsCsv = () => {
    const rows = [
      ["email", "data_cadastro"],
      ...leads.map((l) => [l.email, new Date(l.createdAt).toISOString()]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `femmi-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Sub-abas CRM */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("customers")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subTab === "customers"
                ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Clientes ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("leads")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subTab === "leads"
                ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Newsletter / Leads ({leads.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("contacts")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subTab === "contacts"
                ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" /> Fale Conosco ({contacts.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === "leads" && leads.length > 0 && (
            <button
              type="button"
              onClick={exportLeadsCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-3.5 py-2 text-xs font-bold hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Exportar CSV (Meta Ads)
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-2 text-xs font-semibold hover:border-brand-gold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Atualizar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-stone-400">
          Carregando base de relacionamento...
        </div>
      ) : subTab === "customers" ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 overflow-hidden">
          {customers.length === 0 ? (
            <p className="p-10 text-center text-xs text-stone-500">
              Nenhuma cliente cadastrada em /minha-conta ainda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-950 text-stone-500 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">E-mail</th>
                    <th className="px-4 py-3">Pedidos</th>
                    <th className="px-4 py-3">Total Comprado</th>
                    <th className="px-4 py-3">Cadastro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-semibold text-stone-900 dark:text-white">
                        {c.name}
                      </td>
                      <td className="px-4 py-3 text-stone-600 dark:text-stone-300">{c.email}</td>
                      <td className="px-4 py-3">{c.ordersCount}</td>
                      <td className="px-4 py-3 font-bold text-brand-gold">
                        R$ {c.totalSpent.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-stone-400">
                        {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : subTab === "leads" ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          {leads.length === 0 ? (
            <p className="py-8 text-center text-xs text-stone-500">
              Nenhum e-mail capturado na Newsletter ou Pop-up VIP ainda.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
              {leads.map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-stone-900 dark:text-white">{l.email}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-stone-400">
                      {new Date(l.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteItem("lead", l.id)}
                      className="rounded p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                      title="Excluir lead"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-10 text-center text-xs text-stone-500">
              Nenhuma mensagem recebida pelo Fale Conosco ainda.
            </div>
          ) : (
            contacts.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <strong className="text-stone-950 dark:text-white">{m.name}</strong>
                    <span className="ml-2 text-stone-500">({m.email})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-stone-400">
                      {new Date(m.createdAt).toLocaleString("pt-BR")}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteItem("contact", m.id)}
                      className="rounded p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                      title="Excluir mensagem"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
