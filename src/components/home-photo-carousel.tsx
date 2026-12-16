import { useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export default function HomePhotoCarousel({ photos, fallback, label = "Fotos da tela inicial", full = false }: { photos: string[]; fallback: string; label?: string; full?: boolean }) {
  const [viewport, api] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const images = useMemo(() => photos.length ? photos.filter(Boolean) : [fallback], [photos, fallback]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => { api.off("select", update); api.off("reInit", update); };
  }, [api]);

  useEffect(() => {
    if (!api || images.length < 2 || paused || interacting || reduced) return;
    const timer = window.setInterval(() => { if (!document.hidden) api.scrollNext(); }, 6000);
    return () => window.clearInterval(timer);
  }, [api, images.length, paused, interacting, reduced]);

  return (
    <div
      role="region"
      aria-roledescription="carrossel"
      aria-label={label}
      className={`home-hero-carousel${full ? " home-hero-carousel-full" : ""}`}
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}
    >
      <div ref={viewport} className="home-hero-viewport">
        <div className="home-hero-track">
          {images.map((src, index) => (
            <div key={`${index}-${src}`} role="group" aria-roledescription="slide" aria-label={`Foto ${index + 1} de ${images.length}`} className="home-hero-slide">
              <img src={src || fallback} aria-hidden alt="" className="home-hero-slide-backdrop" loading={index === 0 ? "eager" : "lazy"} />
              <img
                src={src || fallback}
                alt={`${label} ${index + 1}`}
                className="home-hero-slide-image"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                onError={event => { if (event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback; }}
              />
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && <>
        <div className="home-hero-counter" aria-live="polite">{selected + 1} / {images.length}</div>
        <button type="button" className="home-hero-arrow home-hero-arrow-prev" aria-label="Foto anterior" title="Foto anterior" onClick={() => api?.scrollPrev()}><ChevronLeft /></button>
        <button type="button" className="home-hero-arrow home-hero-arrow-next" aria-label="Próxima foto" title="Próxima foto" onClick={() => api?.scrollNext()}><ChevronRight /></button>
        <div className="home-hero-controls">
          <div className="home-hero-dots">
            {images.map((_, index) => <button key={index} type="button" aria-label={`Ir para foto ${index + 1}`} aria-current={selected === index ? "true" : undefined} onClick={() => api?.scrollTo(index)} className={`home-hero-dot${selected === index ? " is-active" : ""}`} />)}
          </div>
          {!reduced && <button type="button" className="home-hero-pause" aria-label={paused ? "Reproduzir fotos" : "Pausar fotos"} title={paused ? "Reproduzir fotos" : "Pausar fotos"} onClick={() => setPaused(value => !value)}>{paused ? <Play /> : <Pause />}</button>}
        </div>
      </>}
    </div>
  );
}
