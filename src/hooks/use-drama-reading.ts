import { useLayoutEffect, useRef, useState } from "react";
import { isReadingLatest } from "@/lib/drama-reading";

/** Follow new content only while the reader is already at the bottom. */
export function useDramaReading(lastId: number | undefined, activity: string, roomKey: string) {
  const feed = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const previousId = useRef(lastId);
  const [unread, setUnread] = useState(false);
  useLayoutEffect(() => {
    following.current = true;
    previousId.current = lastId;
    setUnread(false);
  }, [roomKey]);
  useLayoutEffect(() => {
    const el = feed.current;
    if (!el) { previousId.current = lastId; return; }
    if (following.current) {
      el.scrollTop = el.scrollHeight;
      setUnread(false);
    } else if (lastId !== previousId.current) setUnread(true);
    previousId.current = lastId;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId, roomKey]);
  const onScroll = () => {
    const el = feed.current;
    if (!el) return;
    following.current = isReadingLatest(el.scrollTop, el.scrollHeight, el.clientHeight);
    if (following.current) setUnread(false);
  };
  const jump = () => {
    following.current = true;
    setUnread(false);
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  };
  return { feed, onScroll, jump, unread };
}