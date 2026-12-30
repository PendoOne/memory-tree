import type { Metadata, Viewport } from "next";

import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/italianno/400.css";
import "./globals.css";

import { CONFIG, memories, site } from "@/lib/content";

export const metadata: Metadata = {
  title: `${site.title} — a birthday wish for ${CONFIG.name}`,
  description: site.description,
  applicationName: site.title,
  authors: [{ name: CONFIG.from }],
  openGraph: {
    title: `${site.title} — for ${CONFIG.name}`,
    description: site.description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.title} — for ${CONFIG.name}`,
    description: site.description,
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#04100c",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {memories.map((memory, index) => (
          <link key={index} rel="preload" as="image" href={memory.img} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}