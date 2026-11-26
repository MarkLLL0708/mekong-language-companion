import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDramaReading } from "./use-drama-reading";

describe("Drama smart following", () => {
  it("preserves reading position across typing and messages until the reader jumps", () => {
    const { result, rerender } = renderHook(({ id, activity }) => useDramaReading(id, activity, "room"), { initialProps: { id: 1, activity: "" } });
    const element = document.createElement("div");
    Object.defineProperties(element, { scrollHeight: { value: 1500 }, clientHeight: { value: 400 } });
    result.current.feed.current = element;
    element.scrollTop = 100;
    act(() => result.current.onScroll());
    rerender({ id: 1, activity: "Linh" });
    expect(element.scrollTop).toBe(100);
    expect(result.current.unread).toBe(false);
    rerender({ id: 2, activity: "Linh" });
    expect(element.scrollTop).toBe(100);
    expect(result.current.unread).toBe(true);
    act(() => result.current.jump());
    expect(element.scrollTop).toBe(1500);
    expect(result.current.unread).toBe(false);
  });
  it("clears unread when the reader manually returns to the bottom", () => {
    const { result, rerender } = renderHook(({ id }) => useDramaReading(id, "", "room"), { initialProps: { id: 1 } });
    const element = document.createElement("div");
    Object.defineProperties(element, { scrollHeight: { value: 1500 }, clientHeight: { value: 400 } });
    result.current.feed.current = element;
    act(() => result.current.onScroll());
    rerender({ id: 2 });
    expect(result.current.unread).toBe(true);
    element.scrollTop = 1100;
    act(() => result.current.onScroll());
    expect(result.current.unread).toBe(false);
  });
});