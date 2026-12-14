import type { Metadata, Viewport } from "next";
import "./hunny.css";
import { VEIL0 } from "@/lib/hunny/veil0";

export const metadata: Metadata = {
  title: "Hunny",
  description: "An e-reader for The Book of Hunny and Winnie-the-Pooh, in English and Spanish.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Hunny" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

// Bodoni Moda for titles, the four reading faces, Inter for labels, Pinyon Script for a script cover (hunny.css
// `--script`; Hobbitaciones): from Google Fonts, as in the artifact.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Pinyon+Script&display=swap";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        {/* the veil's first frame across a reload (lib/hunny/veil0.ts) */}
        <script dangerouslySetInnerHTML={{ __html: VEIL0 }} />
        {children}
      </body>
    </html>
  );
}
