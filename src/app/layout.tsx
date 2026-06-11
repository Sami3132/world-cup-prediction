import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-barlow",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WC Predictor — Predict the World Cup 2026",
  description:
    "Predict every match, make your award picks, and climb the leaderboard with friends. World Cup 2026.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  applicationName: "WC Predictor",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://scoreline-world-cup.vercel.app",
  ),
  openGraph: {
    title: "WC Predictor — Predict the World Cup 2026",
    description:
      "Predict every match, make your award picks, and climb the leaderboard with friends. World Cup 2026.",
    type: "website",
    images: ["/FIFA_World_Cup_2026_open_graph.png.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "WC Predictor — Predict the World Cup 2026",
    description:
      "Predict every match, make your award picks, and climb the leaderboard with friends. World Cup 2026.",
    images: ["/FIFA_World_Cup_2026_open_graph.png.webp"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WC Predictor",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0F0C",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5, // never disable zoom (accessibility)
  viewportFit: "cover", // edge-to-edge with safe-area insets
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${barlow.variable} ${barlowCondensed.variable}`}
    >
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
