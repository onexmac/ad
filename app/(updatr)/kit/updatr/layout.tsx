import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
// The games' own faces, for the posters at the top (components/updatr/NextUp.tsx):
// Anton (THE FINALS), Archivo with its width axis (Call of Duty wide, Zenless
// Zone Zero condensed, Stellar Blade's italic) and Michroma (The First Descendant).
import "@fontsource/anton/index.css";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/archivo/standard-italic.css";
import "@fontsource/michroma/index.css";
import { fontVars } from "@/lib/fonts";
import "./globals.css";

const geistSans = localFont({ src: "../../../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", weight: "100 900" });
const geistMono = localFont({ src: "../../../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", weight: "100 900" });
const anton = localFont({ src: "../../../../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2", weight: "400" });
const archivo = localFont({
  src: [
    { path: "../../../../node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2", style: "normal" },
    { path: "../../../../node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-italic.woff2", style: "italic" },
  ],
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const michroma = localFont({ src: "../../../../node_modules/@fontsource/michroma/files/michroma-latin-400-normal.woff2", weight: "400" });
// The labs' remixes (lib/updatr/lab.ts): Chakra Petch's squared numerals, Roboto Condensed.
const chakra = localFont({ src: "../../../../node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff2", weight: "700" });
const condensed = localFont({ src: "../../../../node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-latin-wght-normal.woff2", weight: "100 900" });

export const metadata: Metadata = {
  title: "Updatr",
  description: "Lo que sigo: juegos, collabs, skins, personajes, cine, libros y series.",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Updatr" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#edebe6",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={fontVars({
        "--font-geist-sans": [geistSans, "Geist Variable"],
        "--font-geist-mono": [geistMono, "Geist Mono Variable"],
        "--font-anton": [anton, "Anton"],
        "--font-archivo": [archivo, "Archivo Variable"],
        "--font-michroma": [michroma, "Michroma"],
        "--font-chakra": [chakra, "Chakra Petch"],
        "--font-condensed": [condensed, "Roboto Condensed Variable"],
      })}
    >
      <body data-app className="min-h-full">
        {children}
      </body>
    </html>
  );
}
