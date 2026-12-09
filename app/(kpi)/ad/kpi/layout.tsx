import type { Metadata, Viewport } from "next";
import "./globals.css";

// KPI Adelante: the board, the alerts and the seals going out. Barlow Condensed for numbers and labels, Barlow for
// text, Phosphor for icons; a vvs frame on black.
export const metadata: Metadata = {
  title: "KPI Adelante",
  description: "El tablero de gerencia de Adelante, las alertas de despacho y los sellos que salen: fotografialos y verificalos con la cámara.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "KPI" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

const FONTS =
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,700;1,800;1,900&family=Barlow:wght@400;500;600&display=swap";
const ICONS = ["regular", "fill", "bold"].map((w) => `https://unpkg.com/@phosphor-icons/web@2.1.1/src/${w}/style.css`);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
        {ICONS.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
