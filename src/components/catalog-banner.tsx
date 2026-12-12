import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import heroBanner from "@/assets/loja/catalogo-banner-coca.jpg.asset.json";

/** Topo do catálogo: banner do Juntos+ como 1ª foto + fotos escolhidas no admin. */
export default function CatalogBanner({ photos, onShop }: { photos: string[]; onShop: () => void }) {
  const [viewport, api] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const slides = [heroBanner.url, ...photos.filter(Boolean)];

  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    update(); api.on("select", update); api.on("reInit", update);
    return () => { api.off("select", update); api.off("reInit", update); };
  }, [api]);
  useEffect(() => {
    if (!api || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => { if (!document.hidden) api.scrollNext(); }, 6000);
    return () => window.clearInterval(timer);
  }, [api, slides.length]);

  return <div role="region" aria-roledescription="carrossel" aria-label="Destaques do catálogo" className="relative overflow-hidden bg-black">
    <div ref={viewport} className="overflow-hidden">
      <div className="flex touch-pan-y">
        {slides.map((src, i) => <div key={`${i}-${src}`} role="group" aria-roledescription="slide" aria-label={`Foto ${i + 1} de ${slides.length}`} className="relative min-w-0 flex-[0_0_100%]">
          <div className="relative w-full overflow-hidden" style={{ aspectRatio: "1023 / 343" }}>
            {i === 0
              ? <>
                  <img src={src} alt="Aqui você encontra todo o catálogo Coca-Cola. Produtos de qualidade para abastecer seu comércio." className="h-full w-full object-cover" loading="eager" />
                  {/* botão real sobre o "Compre agora" desenhado na arte */}
                  <button type="button" onClick={onShop} aria-label="Compre agora" className="absolute rounded-full outline-none ring-white/80 transition hover:bg-white/15 focus-visible:ring-2" style={{ left: "7%", top: "83%", width: "21%", height: "12%" }} />
                </>
              : <>
                  <img src={src} aria-hidden alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" />
                  <img src={src} alt={`Foto do catálogo ${i}`} className="relative h-full w-full object-contain" />
                </>}
          </div>
        </div>)}
      </div>
    </div>
    {slides.length > 1 && <>
      <button type="button" aria-label="Foto anterior" onClick={() => api?.scrollPrev()} className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/70 sm:h-10 sm:w-10"><ChevronLeft className="h-5 w-5" /></button>
      <button type="button" aria-label="Próxima foto" onClick={() => api?.scrollNext()} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/70 sm:h-10 sm:w-10"><ChevronRight className="h-5 w-5" /></button>
    </>}
    {/* bolinhas reais por cima das desenhadas na arte */}
    <div className="absolute bottom-[0.8%] left-[50.3%] flex h-[8%] min-h-5 min-w-[9.5%] -translate-x-1/2 items-center justify-center gap-1.5 rounded-full bg-[#1a1a1a]/90 px-2.5 sm:gap-2">
      {slides.map((_, i) => <button key={i} type="button" aria-label={`Ir para foto ${i + 1}`} aria-current={selected === i ? "true" : undefined} onClick={() => api?.scrollTo(i)} className={`h-2 rounded-full transition-all sm:h-2.5 ${selected === i ? "w-5 bg-[#e41e2b] sm:w-6" : "w-2 bg-white sm:w-2.5"}`} />)}
    </div>
  </div>;
}
