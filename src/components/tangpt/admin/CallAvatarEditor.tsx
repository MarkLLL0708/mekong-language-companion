import { useRef, useState } from "react";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deletePersonaMedia, IMAGE_TYPES, MAX_IMAGE_BYTES, uploadPersonaMedia, useMediaUrl } from "@/lib/tangpt-personas";

/** Portrait image used to create the Vidu realtime avatar for video calls. */
export function CallAvatarEditor({ personaId, path, onChange }: { personaId: string; path: string; onChange: (next: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState("");
  const url = useMediaUrl(path);

  async function handleFile(file: File) {
    setError("");
    if (!IMAGE_TYPES.includes(file.type)) { setError("Chỉ nhận ảnh jpeg, png hoặc webp."); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError("Ảnh lớn hơn 8MB."); return; }
    setPercent(0);
    try {
      const uploaded = await uploadPersonaMedia(personaId, file, setPercent);
      if (path) await deletePersonaMedia(path);
      onChange(uploaded);
    } catch { setError("Tải ảnh thất bại."); }
    setPercent(null);
  }

  async function remove() {
    const old = path;
    onChange("");
    await deletePersonaMedia(old);
  }

  return <div className="admin-media">
    {url
      ? <img className="admin-video" src={url} alt="Ảnh chân dung gọi video" style={{ objectFit: "cover" }} />
      : <div className="upload-zone" onClick={() => inputRef.current?.click()}><UserRound /><span>Tải ảnh chân dung cho gọi video (jpeg, png, webp · tối đa 8MB)</span></div>}

    <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(",")} hidden
      onChange={(event) => { const file = event.target.files?.[0]; if (file) handleFile(file); event.target.value = ""; }} />

    {percent !== null && <div className="upload-progress"><span>Đang tải</span><i style={{ width: `${percent}%` }} /><small>{percent}%</small></div>}
    {error && <p className="form-message">{error}</p>}

    <p className="text-sm text-muted-foreground">Nhân vật chỉ hiện nút gọi video khi đã có ảnh này. Nên dùng ảnh chân dung rõ mặt, nhìn thẳng.</p>

    {url && <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>Thay ảnh</Button>
      <Button type="button" variant="outline" size="sm" onClick={remove}>Gỡ ảnh</Button>
    </div>}
  </div>;
}
