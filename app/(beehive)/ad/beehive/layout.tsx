import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

// Beehive: Adelante's devices as spec sheets. Archivo for words, JetBrains Mono for every label and number.
export const metadata: Metadata = {
  title: "Beehive",
  description: "Los dispositivos que diseña Adelante, en 3D: armalos, desarmalos y mirá el boceto del que salieron.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Beehive" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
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
