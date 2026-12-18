import type { Metadata, Viewport } from "next";
import { techFontVars } from "@/lib/tech-fonts";
import "./globals.css";

// Babychain: how it works, Sr. Cubo's diagram, and a live chain. Cal35 crossed with Hunny: JetBrains Mono for labels
// and Chakra Petch for numerals (lib/tech-fonts.ts), Bodoni Moda for titles and Newsreader for the words, from Google
// Fonts as in Hunny and in the artifact.
export const metadata: Metadata = {
  title: "Babychain",
  description: "A history that can only grow, where every record proves where it came from: how it works, and a live chain.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Babychain" },
};

// vvs: black beyond the frame (Safari's bars, the overscroll)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
  colorScheme: "light",
};

const FONTS =
  "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased" style={techFontVars}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>{children}</body>
    </html>
  );
}
