/**
 * The two older layouts (A, the grid, and B, the index) keep the light look
 * the app had before the issue took eva01's (lib/updatr/lab.ts). Their page
 * arrives wearing the app's look (the layout's `<html data-theme>`), so this
 * takes it off as the page is parsed, before anything is painted. Coming
 * from the issue without a reload, the issue has taken it off as it left
 * (MagazineScreen).
 *
 * Their bars are the light ground's: each page exports a `viewport` with
 * `themeColor: "#edebe6"` and `colorScheme: "light"`.
 */
export function PaperLook() {
  return <script dangerouslySetInnerHTML={{ __html: "delete document.documentElement.dataset.theme" }} />;
}
