import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import Navbar from "@/components/direction-3-premium/Layout/Navbar";
import Script from "next/script";

// Fonts are self-hosted (npm packages), so builds never need to reach Google Fonts.

const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-83JLF61H3Y";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Creator Studio — tools, templates & goods from independent creators",
    template: "%s | Creator Studio",
  },
  description:
    "Discover digital products, physical goods and services made by independent creators. Instant downloads, secure checkout.",
  openGraph: {
    title: "Creator Studio",
    description: "Tools, templates & goods from independent creators.",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#1a1220",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-cream"
        >
          Skip to content
        </a>
        <Navbar />
        <div id="main">{children}</div>

        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
