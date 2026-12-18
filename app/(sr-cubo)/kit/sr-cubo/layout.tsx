import type { Metadata, Viewport } from "next";
import "@/lib/sr-cubo/tower.css";

// Sr. Cubo: a pixel puzzle on black, in a vvt frame (the frame runs to the top of the screen and the Dynamic Island
// shows). From the home screen it runs up under a black-translucent status bar, so the frame's corners stay round
// (Red Queen 0.1.3: without Apple's web-app tags the status bar comes out black and the top corners square).
export const metadata: Metadata = {
  title: "Sr. Cubo",
  description: "Un puzzle de cubitos en pixel: girá las filas como un cubo plano, armá cajas de un color con Sr. Cubo, cargá el camión y despachalo antes de que se acabe el tiempo",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Sr. Cubo" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body data-app>{children}</body>
    </html>
  );
}
