import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { CartDialog } from "@/components/cart/CartDialog";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReturnTrip } from "@/components/media/ReturnTrip";
import { global } from "@/content";
import { SmoothScroll } from "@/lib/scroll/SmoothScroll";
import "./globals.css";

// `block`: el título aparece ya en su tipografía, sin el salto de una a otra.
// `subsets` es lo que se precarga; la Δ viene en el archivo griego, que se baja si hace falta.
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-plex",
  display: "block",
});

const SITE_URL = "https://feld-demo.vorelloagency.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: global.title, template: "%s, Feld" },
  description: global.description,
  openGraph: {
    type: "website",
    locale: global.lang.replace("-", "_"),
    siteName: "Feld",
    title: global.title,
    description: global.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ebebeb" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Con el nombre escrito acá, React deja que la página se funda mientras viaja un monitor.
    <html lang={global.lang} className={plex.variable} style={{ viewTransitionName: "root" }}>
      <body>
        <a
          href="#contenido"
          className="fixed top-3 left-3 z-50 -translate-y-24 rounded-control bg-black px-5 py-3 text-white focus:translate-y-0 print:hidden"
        >
          {global.skip}
        </a>
        <SiteHeader />
        <main id="contenido" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter />
        <CartDialog />
        <SmoothScroll />
        <ReturnTrip />
      </body>
    </html>
  );
}
