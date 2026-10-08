import { useEffect, useRef, useState } from "react";
import { ImagePlus, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { HOME_IMAGE_BUCKET, HOME_IMAGE_KEY, loadHomeImage, resolveHomeImage } from "@/lib/home-image";
import { isWebUrl } from "@/lib/store-payments";

export default function HomeImageManager() {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadHomeImage().then(image => {
      setPreview(image.url);
      setUrl(isWebUrl(image.value) ? image.value : "");
      setLoaded(true);
    }).catch(() => setError("Não foi possível carregar a imagem. Reabra esta aba para tentar novamente.")).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  async function save(reset = false) {
    setBusy(true); setError(""); setMessage("");
    try {
      let value = reset ? "" : url.trim();
      if (!reset && file) {
        const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
        const extension = types[file.type];
        if (!extension) throw new Error("Escolha uma foto JPG, PNG ou WebP.");
        if (file.size > 10 * 1024 * 1024) throw new Error("A foto deve ter no máximo 10 MB.");
        const path = `home/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from(HOME_IMAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        value = `storage:${path}`;
      } else if (value && !isWebUrl(value)) {
        throw new Error("Informe um link completo começando com https:// ou http://.");
      } else if (!reset && !value) {
        throw new Error("Escolha uma foto ou informe o link da imagem.");
      }
      const { error } = await supabase.from("site_settings").upsert({ key: HOME_IMAGE_KEY, value }, { onConflict: "key" });
      if (error) throw error;
      setFile(null);
      if (input.current) input.current.value = "";
      setUrl(isWebUrl(value) ? value : "");
      setPreview(await resolveHomeImage(value));
      setMessage(reset ? "Imagem original restaurada." : "Imagem inicial atualizada!");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar a imagem."); }
    finally { setBusy(false); }
  }

  return <section className="panel-card accent-sky panel-in">
    <h2 className="panel-title flex items-center gap-2 text-lg"><ImagePlus />Imagem da tela inicial</h2>
    {error && <p role="alert" className="panel-alert bad mt-3">{error}</p>}
    {message && <p role="status" className="panel-alert ok mt-3">{message}</p>}
    {preview && <img src={preview} alt="Prévia da imagem inicial" className="mt-4 h-56 w-full rounded-lg border border-border bg-card object-contain" />}
    <form className="mt-4 space-y-4" onSubmit={e => { e.preventDefault(); void save(); }}>
      <div><label htmlFor="home-image-file" className="panel-label">Enviar foto (JPG, PNG ou WebP)</label><input id="home-image-file" ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="panel-input" disabled={loading || busy || !loaded} onChange={e => setFile(e.target.files?.[0] ?? null)} /></div>
      <div><label htmlFor="home-image-url" className="panel-label">Link da imagem (opcional)</label><input id="home-image-url" type="url" placeholder="https://" className="panel-input" value={url} disabled={loading || busy || !loaded || !!file} onChange={e => setUrl(e.target.value)} /></div>
      <div className="flex flex-wrap gap-3"><Button type="submit" className="panel-btn" disabled={loading || busy || !loaded}><Save />{busy ? "Salvando..." : loading ? "Carregando..." : "Salvar imagem inicial"}</Button><Button type="button" variant="outline" className="panel-btn-ghost" disabled={loading || busy || !loaded} onClick={() => void save(true)}><RotateCcw />Restaurar imagem original</Button></div>
    </form>
  </section>;
}