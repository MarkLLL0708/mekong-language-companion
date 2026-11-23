import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { askModel } from "./companion.functions";
import { FAST_MODEL } from "./tangpt-config";

const VISION_PROMPT = `Bạn mô tả ngắn gọn (tối đa 15 chữ, tiếng Việt) điều đáng chú ý nhất trong ảnh camera của người đang gọi video: họ đang ở đâu, làm gì, cầm gì, mặc gì. Không đoán tuổi, sức khỏe, sắc tộc. Nếu ảnh tối/mờ/không có gì đáng nói, trả về đúng chữ: KHONG.`;

/** One low-res camera frame → a short scene note the avatar can react to. */
export const describeCallFrame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { image_data: string }) => {
    if (typeof data?.image_data !== "string" || !data.image_data.startsWith("data:image/jpeg;base64,") || data.image_data.length > 400_000) throw new Error("bad_frame");
    return data;
  })
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { note: "" };
    try {
      const raw = (await askModel(apiKey, VISION_PROMPT, [{ role: "user", content: "Ảnh camera hiện tại", image: data.image_data }], FAST_MODEL)).trim();
      const note = raw.replace(/[\n"*#`]/g, " ").slice(0, 120).trim();
      return { note: /^KHONG/i.test(note) ? "" : note };
    } catch (error) {
      console.error("call vision failed", error);
      return { note: "" };
    }
  });
