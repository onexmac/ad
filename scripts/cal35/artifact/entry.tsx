import { createRoot } from "react-dom/client";
import { Cal35 } from "@/components/cal35/Cal35";
import { Desk } from "@/components/cal35/sheet/Desk";

// The labs: eva01, the app with its bench (a late movement in AD, who is editing, a reset); eva04, the same with
// the numpad card inverted (the canvas a card on black, the keys under it). The sheet's four (Marcos, 19 Dec): on
// the phone, eva04 opened straight on the presupuesto's sheet, full (hoja-m) or streamlined (hoja-ml); on a
// desktop, the sheet on its own, full (hoja-d) or streamlined (hoja-dl).
declare const __LAB__: string;
const L = __LAB__;
const root = createRoot(document.getElementById("root")!);
if (L === "hoja-d" || L === "hoja-dl") root.render(<Desk lite={L === "hoja-dl"} lab={L} />);
else root.render(<Cal35 bench lab={L.startsWith("hoja") ? "eva04" : L} inverted={L === "eva04" || L.startsWith("hoja")} hoja={L === "hoja-m" ? "full" : L === "hoja-ml" ? "lite" : undefined} />);
