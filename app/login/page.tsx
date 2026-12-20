"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setError("Credenciais inválidas. Tente novamente.");
        setLoading(false);
      } else {
        router.push("/admin");
      }
    } catch (err) {
      setError("Erro inesperado. Tente novamente mais tarde.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 dark:bg-stone-950">
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-brand-gold mb-2">
          <ShieldCheck className="h-12 w-12" />
        </div>
        <h2 className="mt-4 text-center text-3xl font-serif font-light tracking-tight text-stone-900 dark:text-white">
          Acesso Restrito
        </h2>
        <p className="mt-2 text-center text-sm text-stone-600 dark:text-stone-400">
          Painel de Administração da FEMMI
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-stone-200/50 dark:bg-stone-900/50 dark:border-stone-800">
          <form className="space-y-6" onSubmit={handleLogin}>
            
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-md flex items-center gap-2">
                <Lock className="h-4 w-4" />
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Login
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-stone-400" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-stone-300 rounded-md focus:ring-brand-gold focus:border-brand-gold sm:text-sm bg-white dark:bg-stone-950 dark:border-stone-800 text-stone-900 dark:text-white"
                  placeholder="Digite seu login"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Senha
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-stone-400" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-stone-300 rounded-md focus:ring-brand-gold focus:border-brand-gold sm:text-sm bg-white dark:bg-stone-950 dark:border-stone-800 text-stone-900 dark:text-white"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold tracking-widest uppercase text-white bg-stone-950 hover:bg-brand-gold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-gold transition-colors disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Entrar no Painel"
              )}
            </button>

          </form>

          <div className="mt-6 flex justify-center">
            <Link href="/" className="text-sm font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white flex items-center gap-1 transition-colors">
              <ArrowLeft className="h-4 w-4" /> Voltar para o Site
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
