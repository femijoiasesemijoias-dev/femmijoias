import type { Metadata } from "next";
import { Inter, Playfair_Display, DM_Sans } from "next/font/google";
import "./globals.css";
import Analytics from "@/components/Analytics";
import ConciergeWidget from "@/components/ConciergeWidget";
import WelcomeLeadModal from "@/components/WelcomeLeadModal";
import Providers from "./providers";
import prisma from "@/lib/prisma";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  let metaVerification = process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION || "";
  if (!metaVerification) {
    try {
      const setting = await prisma.siteSetting.findUnique({
        where: { key: "meta_domain_verification" },
      });
      if (setting?.value) metaVerification = setting.value.trim();
    } catch {}
  }

  // Normaliza caso o usuário tenha colado content="..." ou a tag <meta> inteira
  if (metaVerification) {
    const contentMatch = metaVerification.match(/content=["']([^"']+)["']/i);
    if (contentMatch?.[1]) {
      metaVerification = contentMatch[1].trim();
    } else {
      metaVerification = metaVerification.replace(/^["']|["']$/g, "").trim();
    }
  }

  return {
    title: "FEMMI | Semijoias Premium & Prata 925",
    description:
      "Brilhe com leveza e FEMMInilidade. Semijoias em banho de ouro 18k e ródio e joias em Prata 925. De Brasília para todo o Brasil com 5% OFF no PIX.",
    icons: {
      icon: [{ url: "/logo-femmi.svg", type: "image/svg+xml" }],
      shortcut: "/logo-femmi.svg",
      apple: "/logo-femmi.svg",
    },
    ...(metaVerification
      ? {
          other: {
            "facebook-domain-verification": metaVerification,
          },
        }
      : {}),
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${playfair.variable} ${dmSans.variable} h-full antialiased`}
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
