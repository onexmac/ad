import { createRoot } from "react-dom/client";
import { Cal35 } from "@/components/cal35/Cal35";

// eva01: the app with its bench (a late movement in BC, who is editing, a reset).
createRoot(document.getElementById("root")!).render(<Cal35 bench />);
