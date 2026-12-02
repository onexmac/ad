import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "El filtro está atrás",
  description:
    "Análisis probabilístico de la capacidad de los organismos para atravesar el filtro ferminológico mediante la eucariogénesis.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Eukaryote" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1210",
};

// The essay's faces, from Google Fonts as in the artifact: Source Serif 4 for the text, Instrument Sans for the
// apparatus. Cube OS (the figures' controls) comes from The Cubes' own file.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
