import { Cormorant_Garamond, Mukta } from "next/font/google";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import Analytics from "@/components/analytics/Analytics";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import ServiceWorkerRegister from "@/components/pwa/ServiceWorkerRegister";
import { SITE, THEME_COLOR } from "@/constants/site";
import { DEFAULT_SHARE_IMAGE, SITE_TITLE } from "@/lib/metadata";
import "./globals.css";

// Display: Cormorant Garamond, a refined book serif for editorial headings.
const display = Cormorant_Garamond({
  subsets: ["latin"],
  // Variable font: one file covers every weight used. No italic: it was a
  // 39 KB download on every page for the logo's ampersand alone.
  style: ["normal"],
  variable: "--font-display-face",
  display: "swap",
});

// Body and UI: Mukta, designed by Ek Type in India; clear at small sizes.
const body = Mukta({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  ...((SITE.verification.google || SITE.verification.bing) && {
    verification: {
      ...(SITE.verification.google && { google: SITE.verification.google }),
      ...(SITE.verification.bing && { other: { "msvalidate.01": SITE.verification.bing } }),
    },
  }),
  appleWebApp: {
    capable: true,
    title: SITE.shortName,
    statusBarStyle: "default",
  },
  // Fallbacks only: every page sets its own through pageMetadata().
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    title: SITE_TITLE,
    description: SITE.description,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [DEFAULT_SHARE_IMAGE] },
};

export const viewport = {
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }) {
  return (
    <html lang={SITE.language} className={`${display.variable} ${body.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <ServiceWorkerRegister />
        <InstallPrompt />
        <Analytics />
      </body>
    </html>
  );
}