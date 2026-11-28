import maiPhoto from "@/assets/personas/mai-river-boat.jpg.asset.json";
import maiVideo from "@/assets/personas/mai-intro.mp4.asset.json";
import myPhoto from "@/assets/personas/hai-my-pool-smile.jpg.asset.json";
import myVideo from "@/assets/personas/hai-my-intro.mp4.asset.json";
import hanPhoto from "@/assets/personas/gia-han-river-portrait.jpg.asset.json";
import hanVideo from "@/assets/personas/gia-han-intro.mp4.asset.json";
import hanNight from "@/assets/personas/gia-han-city-night.mp4.asset.json";
import minhVideo from "@/assets/personas/uploads/201_1795861692.mp4.asset.json";

/** User-confirmed uploads supplement missing database intros; admin media takes precedence. */
export const CONFIRMED_PERSONA_VIDEOS: Record<string, string> = {
  "minh-da-nang": minhVideo.url,
};

export function personaIntroVideo(slug: string, storedVideo = "") {
  return storedVideo || CONFIRMED_PERSONA_VIDEOS[slug] || "";
}

export const ADDED_FEATURED_PERSONAS = [
  { slug: "mai", name: "Mai", age: 22, city: ["Cần Thơ", "Can Tho"], region: "tay", photo: maiPhoto.url, video: maiVideo.url, gender: "her", quote: ["Gió sông mát rượi, em chừa một chỗ trên xuồng cho anh nè.", "The river breeze is lovely. I saved you a seat on the boat."], vibe: ["Duyên miền sông nước", "Riverside sweetheart"], dialect: ["Giọng Miền Tây", "Mekong accent"] },
  { slug: "hai-my", name: "Hải My", age: 23, city: ["Nha Trang", "Nha Trang"], region: "trung", photo: myPhoto.url, video: myVideo.url, gender: "her", quote: ["Biển đêm đẹp quá, mà thiếu một người ngồi cạnh em.", "The sea looks beautiful tonight. Just missing you beside me."], vibe: ["Tinh nghịch", "Playful romantic"], dialect: ["Miền Trung", "Central Coast"] },
  { slug: "gia-han", name: "Gia Hân", age: 24, city: ["Sài Gòn", "Saigon"], region: "nam", photo: hanPhoto.url, video: hanVideo.url, gender: "her", quote: ["Tan ca rồi, đi dạo bờ sông với em một chút nha?", "Work's finally over. Walk by the river with me?"], vibe: ["Ấm áp, sắc sảo", "Warm & witty"], dialect: ["Giọng Sài Gòn", "Saigon accent"] },
] as const;

/** Extra clips stay separate from photo galleries so Stories never treats a video as a photo. */
export const EXTRA_PERSONA_CLIPS: Record<string, readonly { url: string; poster: string; title: readonly [string, string] }[]> = {
  "gia-han": [{ url: hanNight.url, poster: hanPhoto.url, title: ["Một tối ở Sài Gòn", "A Saigon evening"] }],
};