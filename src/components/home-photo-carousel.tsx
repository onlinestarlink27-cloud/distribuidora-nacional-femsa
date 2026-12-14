import { useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

const clampRatio = (n: number) => (Number.isFinite(n) && n > 0.35 && n < 3 ? n : 0.8);

export default function HomePhotoCarousel({ photos, fallback, label = "Fotos da tela inicial", full = false }: { photos: string[]; fallback: string; label?: string; full?: boolean }) {
  const [viewport, api] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [ratio, setRatio] = useState(0.8);
  const images = useMemo(() => photos.length ? photos : [fallback], [photos, fallback]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    update(); api.on("select", update); api.on("reInit", update);
    return () => { api.off("select", update); api.off("reInit", update); };
  }, [api]);
  useEffect(() => {
    if (!api || images.length < 2 || paused || interacting || reduced) return;
    const timer = window.setInterval(() => { if (!document.hidden) api.scrollNext(); }, 5000);
    return () => window.clearInterval(timer);
  }, [api, images.length, paused, interacting, reduced]);

  // A moldura acompanha a forma real das fotos (mediana das proporções),
  // sem sobrar espaço vazio ao redor de fotos verticais ou quadradas.
  useEffect(() => {
    let alive = true;
    const srcs = (images.length ? images : [fallback]).slice(0, 8);
    const ratios: number[] = [];
    let done = 0;
    const settle = (r: number | null) => {
      if (r !== null) ratios.push(r);
      done += 1;
      if (done !== srcs.length || !alive || !ratios.length) return;
      const sorted = [...ratios].sort((a, b) => a - b);
      const mid = sorted[Math.floor(sorted.length / 2)];
      setRatio(Math.min(1.6, Math.max(0.7, mid)));
    };
    srcs.forEach((src) => {
      const probe = new window.Image();
      probe.onload = () => settle(clampRatio(probe.naturalWidth / probe.naturalHeight));
      probe.onerror = () => settle(null);
      probe.src = src || fallback;
    });
    return () => { alive = false; };
  }, [images, fallback]);

  return <div role="region" aria-roledescription="carrossel" aria-label={label} className="relative w-full min-w-0 overflow-x-clip" onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
    {/* halo vermelho atras da moldura */}
    <div aria-hidden className="pointer-events-none absolute -inset-x-6 -top-8 -bottom-12 -z-10 rounded-[3.5rem] bg-primary/20 blur-3xl" />

    {/* moldura em gradiente, centralizada e com o tamanho da foto */}
    <div className={`home-photo-frame relative mx-auto${full ? " home-photo-frame-full" : ""}`} style={{ "--photo-ratio": ratio } as React.CSSProperties}>
      <div className="relative rounded-[1.75rem] p-[3px] shadow-[0_45px_90px_-35px_rgba(122,10,28,0.75)]" style={{ backgroundImage: "linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 45%, var(--color-primary) 100%)" }}>
        <div ref={viewport} className="overflow-hidden rounded-[1.6rem] bg-background ring-1 ring-inset ring-foreground/5">
          <div className="flex touch-pan-y">
            {images.map((src, index) => <div key={`${index}-${src}`} role="group" aria-roledescription="slide" aria-label={`Foto ${index + 1} de ${images.length}`} className="min-w-0 flex-[0_0_100%]">
              <div className="relative flex w-full items-center justify-center overflow-hidden" style={{ aspectRatio: String(ratio) }}>
                {/* fundo desfocado com a propria foto: preenche as bordas sem faixas brancas */}
                <img src={src || fallback} aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" loading="eager" />
                <div aria-hidden className="absolute inset-0 bg-background/45" />
                <img src={src || fallback} alt={`${label} ${index + 1}`} className="relative h-full w-full object-contain" loading="eager" onError={event => { if (event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback; }} />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-foreground/30 to-transparent" />
              </div>
            </div>)}
          </div>
        </div>

        {images.length > 1 && <>
          <div className="pointer-events-none absolute right-4 top-4 rounded-full bg-foreground/65 px-3 py-1 text-[11px] font-black tracking-widest text-background backdrop-blur-sm">{selected + 1} / {images.length}</div>
          <Button type="button" variant="ghost" size="icon" className="absolute left-2 top-1/2 z-10 h-10 w-10 -translate-y-1/2 rounded-full bg-background/85 text-foreground shadow-lg backdrop-blur-sm hover:bg-background" aria-label="Foto anterior" title="Foto anterior" onClick={() => api?.scrollPrev()}><ChevronLeft className="h-5 w-5" /></Button>
          <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 z-10 h-10 w-10 -translate-y-1/2 rounded-full bg-background/85 text-foreground shadow-lg backdrop-blur-sm hover:bg-background" aria-label="Próxima foto" title="Próxima foto" onClick={() => api?.scrollNext()}><ChevronRight className="h-5 w-5" /></Button>
          <div className="home-photo-pagination absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground/45 px-2 py-1 backdrop-blur-sm">
            {images.map((_, index) => <Button key={index} type="button" variant="ghost" size="icon" className="home-photo-dot h-6 w-6" aria-label={`Ir para foto ${index + 1}`} aria-current={selected === index ? "true" : undefined} onClick={() => api?.scrollTo(index)}><span className={`h-2 w-2 rounded-full transition-all duration-300 ${selected === index ? "w-5 bg-primary" : "bg-background/60"}`} /></Button>)}
            {!reduced && <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-background hover:bg-background/20" aria-label={paused ? "Reproduzir fotos" : "Pausar fotos"} title={paused ? "Reproduzir fotos" : "Pausar fotos"} onClick={() => setPaused(value => !value)}>{paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}</Button>}
          </div>
        </>}
      </div>
    </div>
  </div>;
}
