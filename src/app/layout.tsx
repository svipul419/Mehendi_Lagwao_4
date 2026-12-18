import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";

// Bodoni Moda: high-contrast fashion serif for headings and statements (optical sizes keep it fine at large sizes).
// Jost: geometric sans for reading text, navigation and spaced-capital labels.
const serif = Bodoni_Moda({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Jost({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "Mehendi Lagwao | Contemporary Henna Artistry",
  description: "Bridal, portrait, Arabic and party mehendi in Delhi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the site layout's first script adds motion classes to <html> before React hydrates
    <html lang="en-IN" className={`${serif.variable} ${sans.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
