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
import { PAINT, CUT, firstLook } from "@/lib/updatr/lab";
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
// eva01's polymer look (lib/updatr/lab.ts): Chakra Petch's squared capitals.
const chakra = localFont({ src: "../../../../node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff2", weight: "700" });
// The folio paint (lib/updatr/lab.ts, looks/folio.css): Instrument Serif for the display, Newsreader with its
// optical sizes for reading, Playfair Display's heaviest cut for the masthead.
const instrument = localFont({
  src: [
    { path: "../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", style: "normal" },
    { path: "../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", style: "italic" },
  ],
  weight: "400",
});
const newsreader = localFont({
  src: [
    { path: "../../../../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2", style: "normal" },
    { path: "../../../../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2", style: "italic" },
  ],
  weight: "200 800",
});
const playfair = localFont({ src: "../../../../node_modules/@fontsource/playfair-display/files/playfair-display-latin-800-normal.woff2", weight: "800" });

export const metadata: Metadata = {
  title: "Updatr",
  description: "Lo que sigo: juegos, collabs, skins, personajes, cine, libros y series.",
  appleWebApp: { capable: true, statusBarStyle: "black", title: "Updatr" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  // Black: the issue is a vvt frame on a black screen (components/updatr/Frame.tsx), and Safari's bars are part of the black.
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The app's look, from the first byte: nothing repaints as the page wakes. The two older layouts take it
    // off for themselves (components/updatr/PaperLook.tsx), hence no warning when the attribute has gone.
    <html
      lang="en"
      data-theme={firstLook}
      data-paint={PAINT}
      data-cut={CUT}
      suppressHydrationWarning
      className="h-full antialiased"
      style={fontVars({
        "--font-geist-sans": [geistSans, "Geist Variable"],
        "--font-geist-mono": [geistMono, "Geist Mono Variable"],
        "--font-anton": [anton, "Anton"],
        "--font-archivo": [archivo, "Archivo Variable"],
        "--font-michroma": [michroma, "Michroma"],
        "--font-chakra": [chakra, "Chakra Petch"],
        "--font-instrument": [instrument, "Instrument Serif"],
        "--font-newsreader": [newsreader, "Newsreader Variable"],
        "--font-playfair": [playfair, "Playfair Display"],
      })}
    >
      <body data-app className="min-h-full">
        {children}
      </body>
    </html>
  );
}
