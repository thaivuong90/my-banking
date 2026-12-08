import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { LanguageProvider } from "@/lib/i18n";
import { Nav } from "@/components/Nav";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorker } from "@/components/ServiceWorker";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

export const metadata: Metadata = {
  title: "My Banking",
  description: "Personal savings account tracker",
  applicationName: "My Banking",
  appleWebApp: { capable: true, title: "My Banking", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <ServiceWorker />
        <LanguageProvider>
          <OfflineBanner />
          <AppProvider>
            <Nav />
            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
          </AppProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
