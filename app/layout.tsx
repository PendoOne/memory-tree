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

import { content } from "@/lib/content";

export const metadata: Metadata = {
  title: `${content.site.title} — a birthday wish for ${content.recipient.name}`,
  description: content.site.description,
  applicationName: content.site.title,
  authors: [{ name: content.sender.name }],
  openGraph: {
    title: `${content.site.title} — for ${content.recipient.name}`,
    description: content.site.description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${content.site.title} — for ${content.recipient.name}`,
    description: content.site.description,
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
        {content.photos.map((photo) => (
          <link key={photo.id} rel="preload" as="image" href={photo.src} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}