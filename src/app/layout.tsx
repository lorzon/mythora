import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { UIProvider } from "@/components/Toaster";

const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  src: [
    { path: "../fonts/Inter-Regular.otf", weight: "400" },
    { path: "../fonts/Inter-Medium.otf", weight: "500" },
    { path: "../fonts/Inter-SemiBold.otf", weight: "600" },
    { path: "../fonts/Inter-Bold.otf", weight: "700" },
  ],
});
const interDisplay = localFont({
  variable: "--font-inter-display",
  display: "swap",
  src: [
    { path: "../fonts/InterDisplay-Bold.otf", weight: "700" },
    { path: "../fonts/InterDisplay-ExtraBold.otf", weight: "800" },
    { path: "../fonts/InterDisplay-Black.otf", weight: "900" },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: "Mythora — Marketplace premium da comunidade de frutas e piratas", template: "%s · Mythora" },
  description: "Artes, guias, aulas e serviços digitais de vendedores verificados. Pagamento via Pix com confirmação automática.",
  openGraph: { type: "website", siteName: "Mythora Marketplace", locale: "pt_BR" },
};

export const viewport: Viewport = { themeColor: "#05040b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${interDisplay.variable}`}>
      <body className="aurora flex min-h-screen flex-col">
        <UIProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </UIProvider>
      </body>
    </html>
  );
}
