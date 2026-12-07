import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "s2 Engine",
  description: "Updatr's s2 engine as an engineering drawing: the route a story takes, its libraries, its thirteen gates and its ledger.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "s2 Engine" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#171717",
};

// Before the first paint: the drawing will build itself piece by piece (lib/s2engine/drawing.js), so its pieces wait
// hidden. If the script hasn't taken over in 5 s, or the reader asks for less motion, everything is simply there.
const UP = `(function(){var d=document.documentElement;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("s2-up");setTimeout(function(){if(!d.classList.contains("s2-live"))d.classList.remove("s2-up")},5000)})()`;

// The drawing's faces, from Google Fonts as in the artifact: Inter for the lettering, IBM Plex Mono for the numbers.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: UP }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
