"use client";

import { useState } from "react";
import type { Item } from "@/data/updatr/types";
import { countdown, daysFrom } from "@/lib/updatr/format";
import { keepCard, useSaved } from "@/lib/updatr/saved";
import { useWatching } from "@/lib/updatr/watch";
import { Bookmark, Eye } from "./Bookmark";
import { Cross, DiamondKey, type Fan, type FanChoice } from "./LikeFan";

type Act = "watch" | "save" | "unwatch";

/**
 * The bookmark key, a diamond as the like key is (Marcos, 11 Dec: "The
 * bookmark icon is going to have the diamond approach of the like button.
 * Left is watch (eye icon), up is remove watch (x), right is going to be
 * bookmark"): watch the entry's date (Watching), stop watching it, or save it
 * for later (the page after the cover). Remove watch is there only while the
 * entry is watched; saving what is saved takes it out.
 */
const CHOICES: FanChoice<Act>[] = [
  { v: "watch", dx: -60, dy: -80, label: "Watch its date", tag: "Watch" },
  { v: "save", dx: 60, dy: -80, label: "Save for later", tag: "Save" },
  { v: "unwatch", dx: 0, dy: -160, label: "Stop watching", tag: "Unwatch" },
];

export function ItemSave({ item, say, onFollowChange }: { item: Item; say: (text: string) => void; onFollowChange?: (on: boolean) => void }) {
  const watch = useWatching();
  const saved = useSaved();
  const [fan, setFan] = useState<Fan>(null);
  const watched = watch.has(item.id);
  const kept = saved.has(item.id);
  const pick = (v: Act) => {
    if (v === "watch") {
      keepCard(item);
      if (!watched) {
        watch.toggle(item.id);
        onFollowChange?.(true);
      }
      say(item.when && daysFrom(item.when) >= 0 ? `Watching · ${item.when.slice(8, 10)}.${item.when.slice(5, 7)} · ${countdown(item.when)}` : "Watching for updates");
    } else if (v === "unwatch") {
      if (watched) {
        watch.toggle(item.id);
        onFollowChange?.(false);
      }
      say("Stopped watching");
    } else {
      const on = saved.toggle(item.id);
      if (on) keepCard(item);
      say(on ? "Saved · after the cover" : "Taken out of saved");
    }
  };
  return (
    <DiamondKey
      choices={CHOICES}
      icon={(v, on) => (v === "watch" ? <Eye on={on} size="18px" /> : v === "save" ? <Bookmark on={on} size="18px" /> : <Cross />)}
      chosen={(v) => (v === "watch" ? watched : v === "save" ? kept : false)}
      off={(v) => v === "unwatch" && !watched}
      face={kept || !watched ? <Bookmark on={kept} size="18px" /> : <Eye on size="18px" />}
      faceKey={kept ? "saved" : watched ? "watched" : "none"}
      keyClass={kept || watched || fan ? "bg-ink text-paper" : "border border-ink bg-ground/85 text-ink backdrop-blur-md"}
      label={`${kept ? "Saved" : "Not saved"}, ${watched ? "watching" : "not watching"}: ${item.title}. Watch, save or stop watching`}
      fan={fan}
      setFan={setFan}
      onPick={(v) => pick(v)}
      enabled
    />
  );
}
