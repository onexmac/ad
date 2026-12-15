import type { Metadata, Viewport } from "next";
import { techFontVars } from "@/lib/tech-fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hello World",
  description: "Prueba del pipeline NERV.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Hello World" },
};

// vvv: black beyond the frame (Safari's bars, the overscroll).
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
    <html lang="es" className="antialiased" style={techFontVars}>
      <body>{children}</body>
    </html>
  );
}
