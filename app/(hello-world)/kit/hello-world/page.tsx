import { Hello } from "./Hello";
import { HW_VERSION } from "./version";

// The version is read from CHANGELOG.md on the server, so it is in the page from the first paint.
export default function Page() {
  return <Hello version={HW_VERSION} />;
}
