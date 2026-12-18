import { Cal35 } from "@/components/cal35/Cal35";

// Cal35 runs on the client: the canvas and its chains live on the device until the dev stack takes them.
// The bench (eva01's tools) stays out of the app.
export default function Page() {
  return <Cal35 bench={false} />;
}
