import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Persona media has no direct client read policy: display URLs are minted
 *  server-side with the service client, only for authorized sessions. */
export const signPersonaMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ paths: z.array(z.string().min(1).max(500)).max(200) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const entries = await Promise.all(
      data.paths.map(async (path) => {
        try {
          const { data: signed } = await supabaseAdmin.storage.from("persona-media").createSignedUrl(path, 3600);
          return [path, signed?.signedUrl ?? ""] as const;
        } catch {
          return [path, ""] as const;
        }
      }),
    );
    return Object.fromEntries(entries) as Record<string, string>;
  });
