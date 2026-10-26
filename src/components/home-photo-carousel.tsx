import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePhotoCarousel({ photos, fallback }: { photos: string[]; fallback: string }) {
  const [viewport, api] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const images = photos.length ? photos : [fallback];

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

  return <div role="region" aria-roledescription="carrossel" aria-label="Fotos da tela inicial" className="w-full min-w-0" onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
    <div ref={viewport} className="overflow-hidden">
      <div className="flex touch-pan-y">
        {images.map((src, index) => <div key={`${index}-${src}`} role="group" aria-roledescription="slide" aria-label={`Foto ${index + 1} de ${images.length}`} className="min-w-0 flex-[0_0_100%]">
          <div className="flex aspect-[16/10] w-full items-center justify-center">
            <img src={src || fallback} alt={`Imagem da tela inicial ${index + 1}`} className="h-full w-full object-contain" loading={index === 0 ? "eager" : "lazy"} onError={event => { if (event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback; }} />
          </div>
        </div>)}
      </div>
    </div>
    {images.length > 1 && <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
      <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Foto anterior" title="Foto anterior" onClick={() => api?.scrollPrev()}><ChevronLeft className="h-4 w-4" /></Button>
      <div className="flex max-w-full flex-wrap justify-center gap-1">
        {images.map((_, index) => <Button key={index} type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Ir para foto ${index + 1}`} aria-current={selected === index ? "true" : undefined} onClick={() => api?.scrollTo(index)}><span className={`h-2 w-2 rounded-full ${selected === index ? "bg-primary" : "bg-muted-foreground/40"}`} /></Button>)}
      </div>
      <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Próxima foto" title="Próxima foto" onClick={() => api?.scrollNext()}><ChevronRight className="h-4 w-4" /></Button>
      {!reduced && <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={paused ? "Reproduzir fotos" : "Pausar fotos"} title={paused ? "Reproduzir fotos" : "Pausar fotos"} onClick={() => setPaused(value => !value)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</Button>}
    </div>}
  </div>;
}