import { describe, expect, it } from "vitest";
import { ADDED_FEATURED_PERSONAS, EXTRA_PERSONA_CLIPS, personaIntroVideo } from "./featured-personas";
import minhVideo from "@/assets/personas/uploads/201_1795861692.mp4.asset.json";

describe("new featured character locations and media", () => {
  it("assigns the confirmed 201 clip to Minh without assigning it to another persona", () => {
    expect(personaIntroVideo("minh-da-nang")).toBe(minhVideo.url);
    expect(personaIntroVideo("hai-my")).toBe("");
  });
  it("preserves a subsequently saved admin introduction", () => {
    expect(personaIntroVideo("minh-da-nang", "/updated-intro.mp4")).toBe("/updated-intro.mp4");
  });
  it("retains Mai in Can Tho with her riverboat introduction", () => {
    const mai = ADDED_FEATURED_PERSONAS.find((p) => p.slug === "mai");
    expect(mai?.region).toBe("tay");
    expect(mai?.city[0]).toBe("Cần Thơ");
    expect(mai?.video.endsWith("mai-intro.mp4")).toBe(true);
  });
  it("places Hai My on the Central Coast with the poolside introduction", () => {
    const my = ADDED_FEATURED_PERSONAS.find((p) => p.slug === "hai-my");
    expect(my?.city[0]).toBe("Nha Trang");
    expect(my?.region).toBe("trung");
    expect(my?.age).toBe(23);
    expect(my?.video.endsWith("hai-my-intro.mp4")).toBe(true);
  });
  it("places Gia Han in Saigon and retains both clips outside photo galleries", () => {
    const han = ADDED_FEATURED_PERSONAS.find((p) => p.slug === "gia-han");
    expect(han?.city[0]).toBe("Sài Gòn");
    expect(han?.region).toBe("nam");
    expect(han?.age).toBe(24);
    expect(han?.video.endsWith("gia-han-intro.mp4")).toBe(true);
    expect(EXTRA_PERSONA_CLIPS['gia-han']?.[0]?.url.endsWith("gia-han-city-night.mp4")).toBe(true);
  });
});