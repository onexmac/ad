import type { Metadata, Viewport } from "next";
import "./globals.css";

// Costanera: a coastal freeway race, 3D under a 16-bit arcade's pixels. Its type is its own bitmap font (lib/costanera/hud.js).
export const metadata: Metadata = {
  title: "Costanera",
  description: "Una carrera por la costanera: autopistas y carretera de dos vías junto al Pacífico, con tráfico, en 3D bajo píxeles de arcade.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Costanera" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
