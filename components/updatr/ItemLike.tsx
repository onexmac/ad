"use client";

import { useState } from "react";
import type { Item } from "@/data/updatr/types";
import { setVerdict, useTaste, verdictOf, type Verdict } from "@/lib/updatr/taste";
import { commentOf, useComments } from "@/lib/updatr/comments";
import { LikeFan, type Fan } from "./LikeFan";
import { openComment } from "./CommentBox";

/**
 * More like this, or less, or a comment: the open entry's verdict, through
 * the like fan, or a few words through its top choice (the comment box).
 * Picking the verdict already given takes it back. It teaches the taste model
 * (lib/updatr/taste.ts), which picks part of the next issue; the comments are
 * read by the edition's next run and the month's nodes audit.
 */
export function ItemLike({ item, say }: { item: Item; say: (text: string) => void }) {
  useTaste();
  useComments();
  const [fan, setFan] = useState<Fan>(null);
  const verdict = verdictOf(item.id);
  const choose = (v: Verdict) => {
    const next = verdict === v ? null : v;
    setVerdict(item, next);
    say(next === "like" ? "More like this" : next === "dislike" ? "Less like this" : "No opinion");
  };
  return (
    <LikeFan
      verdict={verdict}
      commented={!!commentOf(item.id)}
      fan={fan}
      setFan={setFan}
      onChoose={choose}
      onComment={(from, home) =>
        openComment({
          item,
          from,
          home,
          onDone: (said) => {
            if (said === "kept") say("Comment kept for the next edition");
            else if (said === "taken back") say("Comment taken back");
          },
        })
      }
      enabled
    />
  );
}
