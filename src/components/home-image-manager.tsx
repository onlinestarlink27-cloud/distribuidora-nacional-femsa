import { useEffect, useRef, useState } from "react";
import { ImagePlus, Save, RotateCcw, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { HOME_IMAGE_BUCKET, HOME_IMAGE_KEY, loadHomeImage, resolveHomePhotos, type GalleryKey, type HomePhoto } from "@/lib/home-image";
import { isWebUrl } from "@/lib/store-payments";

type DraftPhoto = HomePhoto & { id: string; file?: File };
export default function HomeImageManager({ galleryKey = HOME_IMAGE_KEY, title = "Fotos da tela inicial", fallback = "" }: { galleryKey?: GalleryKey; title?: string; fallback?: string }) {
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);
  const release = () => { objectUrls.current.forEach(value => URL.revokeObjectURL(value)); objectUrls.current = []; };

  useEffect(() => {
    let alive = true;
    loadHomeImage(galleryKey).then(image => {
      if (!alive) return;
      setPhotos(image.images.map(photo => ({ ...photo, url: photo.url || fallback, id: crypto.randomUUID() })));
      setLoaded(true);
    }).catch(() => { if (alive) setError("Não foi possível carregar as fotos. Reabra esta aba para tentar novamente."); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; release(); };
  }, [galleryKey, fallback]);

  function addFiles(files: FileList | null) {
    if (!files) return;
    setError(""); setMessage("");
    const added: DraftPhoto[] = [];
    for (const file of Array.from(files)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Escolha fotos JPG, PNG ou WebP."); return; }
      if (file.size > 10 * 1024 * 1024) { setError("Cada foto deve ter no máximo 10 MB."); return; }
    }
    for (const file of Array.from(files)) {
      const preview = URL.createObjectURL(file); objectUrls.current.push(preview);
      added.push({ id: crypto.randomUUID(), value: "", url: preview, file });
    }
    setPhotos(current => [...current, ...added]);
    if (input.current) input.current.value = "";
  }

  function addUrl() {
    const value = url.trim();
    if (!isWebUrl(value)) { setError("Informe um link completo começando com https:// ou http://."); return; }
    setPhotos(current => [...current, { id: crypto.randomUUID(), value, url: value }]);
    setUrl(""); setError(""); setMessage("");
  }

  function move(index: number, delta: number) {
    setPhotos(current => {
      const next = [...current]; const target = index + delta;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setMessage("");
  }

  async function save(reset = false) {
    setBusy(true); setError(""); setMessage("");
    try {
      if (!reset && url.trim()) throw new Error("Clique em Adicionar link antes de salvar as fotos.");
      const pending = reset ? [{ id: crypto.randomUUID(), value: "", url: "" }] : photos;
      const persisted: DraftPhoto[] = [];
      for (const photo of pending) {
        let value = photo.value;
        if (photo.file) {
          const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
          const extension = extensions[photo.file.type];
          if (!extension) throw new Error("Escolha fotos JPG, PNG ou WebP.");
          const path = `home/${crypto.randomUUID()}.${extension}`;
          const { error: uploadError } = await supabase.storage.from(HOME_IMAGE_BUCKET).upload(path, photo.file, { contentType: photo.file.type, upsert: false });
          if (uploadError) throw uploadError;
          value = `storage:${path}`;
        }
        persisted.push({ id: photo.id, value, url: photo.url });
      }
      // Keep successful uploads in the draft so a retry does not upload them again.
      setPhotos(persisted);
      const values = persisted.map(photo => photo.value);
      const value = reset || !values.length ? "" : JSON.stringify(values);
      const { error: saveError } = await supabase.from("site_settings").upsert({ key: galleryKey, value }, { onConflict: "key" });
      if (saveError) throw saveError;
      const resolved = await resolveHomePhotos(value, galleryKey);
      setPhotos(resolved.map(photo => ({ ...photo, url: photo.url || fallback, id: crypto.randomUUID() })));
      release(); setUrl("");
      setMessage(reset ? "Imagem original restaurada." : "Fotos atualizadas!");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar as fotos."); }
    finally { setBusy(false); }
  }

  const disabled = loading || busy || !loaded;
  return <section className="panel-card accent-sky panel-in">
    <h2 className="panel-title flex items-center gap-2 text-lg"><ImagePlus />{title}</h2>
    {error && <p role="alert" className="panel-alert bad mt-3">{error}</p>}
    {message && <p role="status" className="panel-alert ok mt-3">{message}</p>}
    <ol className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {photos.map((photo, index) => <li key={photo.id} className="min-w-0">
        {photo.url ? <img src={photo.url} alt={`Prévia da foto ${index + 1}`} className="aspect-video w-full rounded-lg border border-border bg-card object-contain" /> : <div className="flex aspect-video items-center justify-center rounded-lg border border-border bg-card text-sm text-muted-foreground">Imagem original</div>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="panel-label mr-auto">{index === 0 ? "Foto principal" : `Foto ${index + 1}`}</span>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={disabled || index === 0} aria-label={`Mover foto ${index + 1} antes`} title="Mover antes" onClick={() => move(index, -1)}><ArrowUp className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={disabled || index === photos.length - 1} aria-label={`Mover foto ${index + 1} depois`} title="Mover depois" onClick={() => move(index, 1)}><ArrowDown className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8 text-destructive" disabled={disabled} aria-label={`Remover foto ${index + 1}`} title="Remover foto" onClick={() => { setPhotos(current => current.filter(item => item.id !== photo.id)); setMessage(""); }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </li>)}
    </ol>
    <form className="mt-5 space-y-4" onSubmit={e => { e.preventDefault(); void save(); }}>
      <div><label htmlFor="home-image-file" className="panel-label">Adicionar fotos (JPG, PNG ou WebP)</label><input id="home-image-file" ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="panel-input" disabled={disabled} onChange={e => addFiles(e.target.files)} /></div>
      <div><label htmlFor="home-image-url" className="panel-label">Link da imagem (opcional)</label><div className="flex flex-wrap gap-2"><input id="home-image-url" type="url" placeholder="https://" className="panel-input min-w-0 flex-1" value={url} disabled={disabled} onChange={e => setUrl(e.target.value)} /><Button type="button" variant="outline" disabled={disabled || !url.trim()} onClick={addUrl}><ImagePlus />Adicionar link</Button></div></div>
      <div className="flex flex-wrap gap-3"><Button type="submit" className="panel-btn" disabled={disabled}><Save />{busy ? "Salvando..." : loading ? "Carregando..." : "Salvar fotos"}</Button><Button type="button" variant="outline" className="panel-btn-ghost" disabled={disabled} onClick={() => void save(true)}><RotateCcw />Restaurar imagem original</Button></div>
    </form>
  </section>;
}
