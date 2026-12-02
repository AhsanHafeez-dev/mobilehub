import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, Montserrat, Permanent_Marker } from "next/font/google";
import { STORE_NAME } from "@/lib/constants";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

// const montserrat = Montserrat({
//   subsets: ["latin"],
//   weight: ["800", "900"],
//   variable: "--font-montserrat",
//   display: "swap",
// });


const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
})
const permanentMarker = Permanent_Marker({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marker",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${STORE_NAME} | Mobiles & Accessories in Pakistan`,
    template: `%s | ${STORE_NAME}`,
  },
  description:
    "Shop smartphones, chargers, earbuds, cases, smartwatches and mobile accessories at the best prices with fast delivery across Pakistan.",
  applicationName: STORE_NAME,
  keywords: [
    "mobile accessories",
    "smartphones",
    "earbuds",
    "chargers",
    "smartwatches",
    "Pakistan",
    STORE_NAME,
  ],
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: STORE_NAME,
    title: `${STORE_NAME} | Mobiles & Accessories`,
    description:
      "Genuine mobile accessories and smartphones with cash on delivery across Pakistan.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A192F",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${montserrat.variable} ${permanentMarker.variable}`}
    >
      <body className="min-h-screen bg-navy font-sans text-white antialiased">
        {children}
      </body>
    </html>
  );
}
