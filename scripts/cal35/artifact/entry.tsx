import { createRoot } from "react-dom/client";
import { Cal35 } from "@/components/cal35/Cal35";

// The labs: eva01, the app with its bench (a late movement in AD, who is editing, a reset); eva04, the same with
// the numpad card inverted (the canvas a card on black, the keys under it).
declare const __LAB__: string;
createRoot(document.getElementById("root")!).render(<Cal35 bench lab={__LAB__} inverted={__LAB__ === "eva04"} />);
