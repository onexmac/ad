import type { Metadata, Viewport } from "next";
import { techFontVars } from "@/lib/tech-fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cal35 · 120 Hz",
  description: "Prueba de 120 Hz: cuántos cuadros le da el iPhone a una página web.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Cal35" },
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
