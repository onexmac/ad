import { createRoot } from "react-dom/client";
import { Probe } from "@/app/(cal35hz)/ad/cal35/Probe";

// Cal35's 120 Hz probe as an artifact: the app's own component, its version and changelog carried in the page.
declare const __VERSION__: string;
declare const __CHANGELOG__: string;
(window as { HZ_CHANGELOG?: string }).HZ_CHANGELOG = __CHANGELOG__;
createRoot(document.getElementById("root")!).render(<Probe version={__VERSION__} artifact />);
