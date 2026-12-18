import type { Metadata, Viewport } from "next";
import { techFontVars } from "@/lib/tech-fonts";
import "./globals.css";

// Babychain: how it works, Sr. Cubo's diagram, and a live chain. Technical minimalism: Inter, JetBrains Mono for
// labels, Chakra Petch for numerals.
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased" style={techFontVars}>
      <body>{children}</body>
    </html>
  );
}
