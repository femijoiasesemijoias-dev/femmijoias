import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Analytics from "@/components/Analytics";
import ConciergeWidget from "@/components/ConciergeWidget";
import WelcomeLeadModal from "@/components/WelcomeLeadModal";
import Providers from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FEMMI | Semijoias Premium, Prata 925 & Moissanite",
  description:
    "Brilhe com leveza e FEMMInilidade. Semijoias em banho de ouro 18k e ródio, Prata 925 e joias em Moissanite sob encomenda. De Brasília para todo o Brasil com 5% OFF no PIX.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#fbf8f3] text-[#1f1b18] dark:bg-[#0f0e0d] dark:text-[#f5f2ed] font-sans">
        <Providers>
          <Analytics />
          {children}
          <ConciergeWidget />
          <WelcomeLeadModal />
        </Providers>
      </body>
    </html>
  );
}
