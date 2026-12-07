import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { withBasePath } from "@/lib/basePath";

const inter = localFont({
  src: "../../public/fonts/InterVariable.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "ProfeKit Horarios — Horarios Escolares Inteligentes para Chile",
  description:
    "Genera horarios escolares sin choques, adaptados a la Ley 20.903, PIE y la realidad de colegios chilenos. Licencia individual desde $19.990 al mes y plan Institucional con factura electrónica.",
  icons: {
    icon: [
      { url: withBasePath("/isotipo_450.png"), type: "image/png" },
      { url: withBasePath("/icons/favicon.svg"), type: "image/svg+xml" },
    ],
    apple: [{ url: withBasePath("/isotipo_450.png"), type: "image/png" }],
  },
  manifest: withBasePath("/site.webmanifest"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} h-full scroll-smooth`} suppressHydrationWarning>
      <body className="min-h-full bg-background text-foreground antialiased">
        <ThemeProvider>
          <TooltipProvider delayDuration={150}>
            <ToastProvider>{children}</ToastProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
