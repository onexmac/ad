import { franchises } from "@/data/updatr/items";
import { editions } from "@/lib/updatr/editions";
import { MagazineScreen } from "@/components/updatr/MagazineScreen";
import { UpdatrLoading } from "@/components/loading/apps";
import { CutGuard } from "@/components/updatr/CutGuard";

export default function Page() {
  return (
    <>
      <CutGuard />
      <MagazineScreen editions={editions} franchises={franchises} />
      <UpdatrLoading />
    </>
  );
}
