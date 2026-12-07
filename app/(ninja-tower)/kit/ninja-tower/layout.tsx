import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ninja Tower",
  description: "Una torre sin fin: un ninja trepa de pared a pared, corta espíritus en el aire y esquiva las púas.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Ninja Tower" },
};

// vvv: black beyond the frame, under the phone's bars too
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
    <html lang="en">
      <body data-app>{children}</body>
    </html>
  );
}
