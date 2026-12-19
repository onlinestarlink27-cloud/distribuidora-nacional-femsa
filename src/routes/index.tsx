import { useEffect, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Armchair,
  BookOpen,
  CheckCircle2,
  Flag,
  Gift,
  House,
  Laptop,
  Menu,
  MessageCircle,
  Search,
  Snowflake,
  Store,
  UserRound,
  X,
} from "lucide-react";
import cokeScript from "@/assets/coca-cola-script.png";
import heroPhoto from "@/assets/home-comercio-premium.jpg.asset.json";
import whatsappGlyph from "@/assets/whatsapp-glyph-white-crop.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useMobileFullscreen } from "@/hooks/use-mobile-fullscreen";
import { HOME_IMAGE_KEY, loadHomeImage } from "@/lib/home-image";
import HomePhotoCarousel from "@/components/home-photo-carousel";
import RegistrationLogin from "@/components/registration-login";
import benefitsImage from "@/assets/beneficios-home.jpeg.asset.json";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type IndexProps = {
  tenantPhone?: string;
  tenantApkUrl?: string | null;
  tenantApkVersion?: string | null;
  tenantName?: string | null;
  tenantCode?: string | null;
};

const BENEFITS = [
  { title: <>Freezer Expositor<br />de 1 e 2 Portas</>, icon: Snowflake },
  { title: <>Mesa e Cadeiras<br />para seu comércio</>, icon: Armchair },
  { title: <>Banner<br />de divulgação</>, icon: Flag },
  { title: <>Fachada do<br />seu comércio</>, icon: Store },
];

const STEPS = [
  { title: <>Faça seu<br />cadastro</>, icon: Laptop },
  { title: <>Aguarde<br />a análise</>, icon: Search },
  { title: <>Aprove seu<br />benefício</>, icon: CheckCircle2 },
];

export default function Index({ tenantPhone, tenantName, tenantCode }: IndexProps = {}) {
  useMobileFullscreen();
  const [menuOpen, setMenuOpen] = useState(false);
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [phone, setPhone] = useState<string>(tenantPhone ?? "5583991296874");
  const [homePhotos, setHomePhotos] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadHomeImage().then(image => { if (alive) setHomePhotos(image.images.map(photo => photo.url)); }).catch(() => {});
    void refresh();
    const channel = supabase.channel("home-image-settings").on("postgres_changes", { event: "*", schema: "public", table: "site_settings", filter: `key=eq.${HOME_IMAGE_KEY}` }, refresh).subscribe();
    const timer = setInterval(refresh, 45 * 60 * 1000);
    window.addEventListener("focus", refresh);
    return () => { alive = false; clearInterval(timer); window.removeEventListener("focus", refresh); void supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (tenantPhone) {
      setPhone(tenantPhone);
      return;
    }
    let alive = true;
    supabase.from("site_settings").select("key,value").in("key", ["whatsapp_phone", "whatsapp_phone_intl"]).then(({ data }) => {
      if (!alive || !data) return;
      const map = new Map(data.map(row => [row.key, row.value]));
      const active = map.get("whatsapp_phone") || map.get("whatsapp_phone_intl");
      if (active) setPhone(active);
    });
    return () => { alive = false; };
  }, [tenantPhone]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  const whatsMessage = tenantName
    ? `Olá ${tenantName}! Tenho interesse no programa Coca-Cola e gostaria de receber os equipamentos para o meu estabelecimento. Poderia me enviar mais informações, por favor?`
    : "Olá! Tenho interesse no programa Coca-Cola e gostaria de receber os equipamentos para o meu estabelecimento. Poderia me enviar mais informações, por favor?";
  const whats = `https://wa.me/${phone}?text=${encodeURIComponent(whatsMessage)}`;
  const cadastroHref = tenantCode ? `/cadastro?u=${encodeURIComponent(tenantCode)}` : "/cadastro";
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="home-premium">
      <header className="home-reference-header">
        <div className="home-reference-header-inner">
          <a href="#top" className="home-reference-brand" aria-label="Distribuidora Nacional — Início">
            <span className="home-reference-brand-name">Distribuidora<br />Nacional</span>
            <span className="home-reference-divider" aria-hidden="true" />
            <span className="home-reference-ambev">AmBev</span>
            <span className="home-reference-divider" aria-hidden="true" />
            <span className="home-reference-juntos">Juntos<span>+</span></span>
          </a>

          <nav id="home-navigation" className={`home-reference-nav${menuOpen ? " is-open" : ""}`} aria-label="Navegação principal">
            <a href="#top" className="is-current" onClick={closeMenu}><House />Início</a>
            <a href="#beneficios" aria-haspopup="dialog" onClick={event => { event.preventDefault(); closeMenu(); setBenefitsOpen(true); }}><Gift />Meus Benefícios</a>
            <a href="/loja" onClick={closeMenu}><BookOpen />Catálogo</a>
            <a href="/loja?area=cliente" onClick={closeMenu}><UserRound />Área do Cliente</a>
             <a href="#acompanhar" onClick={event => { event.preventDefault(); closeMenu(); setLoginOpen(true); }}><UserRound />Já sou cliente</a>
            <a href={whats} target="_blank" rel="noopener noreferrer" onClick={closeMenu}><MessageCircle />Fale Conosco</a>
          </nav>

          <div className="home-reference-header-actions">
            <a className="home-reference-whats" href={whats} target="_blank" rel="noopener noreferrer" aria-label="Fale pelo WhatsApp"><img src={whatsappGlyph.url} alt="" /><span>Fale pelo WhatsApp</span></a>
            <button type="button" className="home-reference-menu" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="home-navigation" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      <section id="top" className="home-reference-hero" aria-labelledby="home-reference-title" style={{ backgroundImage: `url("${heroPhoto.url}")`, backgroundSize: "cover", backgroundPosition: "center" }}>
        <HomePhotoCarousel photos={homePhotos} fallback={heroPhoto.url} />
        <div className="home-reference-hero-shade" aria-hidden="true" />
        <div className="home-reference-hero-content">
          <h1 id="home-reference-title">Mais vantagens<br />para o seu <span>comércio!</span></h1>
          <p>Faça seu cadastro e tenha acesso a benefícios<br className="home-reference-desktop-break" /> exclusivos da Coca-Cola e AmBev.</p>
          <a className="home-reference-signup" href={cadastroHref}><UserRound /><span>Realizar Cadastro</span><ArrowRight /></a>
        </div>
        <div id="beneficios" className="home-reference-benefits" aria-label="Benefícios do programa">
          {BENEFITS.map(item => <div key={item.title.props.children[0]} className="home-reference-benefit"><item.icon /><strong>{item.title}</strong></div>)}
        </div>
      </section>

      <section className="home-reference-steps" aria-labelledby="home-reference-steps-title" style={{ "--home-steps-image": `url("${heroPhoto.url}")` } as CSSProperties}>
        <div className="home-reference-steps-heading">
          <h2 id="home-reference-steps-title">Como <span>funciona?</span></h2>
          <p>É simples e rápido:</p>
        </div>
        <div className="home-reference-steps-grid">
          {STEPS.map((step, index) => <article key={index} className="home-reference-step">
            <span className="home-reference-step-number">{index + 1}</span>
            <step.icon />
            <strong>{step.title}</strong>
            {index < STEPS.length - 1 && <ArrowRight className="home-reference-step-arrow" aria-hidden="true" />}
          </article>)}
        </div>
      </section>

      <footer className="home-reference-footer" id="contato">
        <div className="home-reference-footer-brands" aria-label="Marcas do catálogo">
          <img src={cokeScript} alt="Coca-Cola" />
          <span className="home-reference-footer-divider" />
          <span className="home-reference-fanta">FANTA</span>
          <span className="home-reference-footer-divider" />
          <span className="home-reference-sprite">Sprite.</span>
          <span className="home-reference-footer-divider" />
          <span className="home-reference-footer-ambev">AmBev</span>
        </div>
        <div className="home-reference-footer-action">
          <div className="home-reference-footer-juntos"><strong>Juntos<span>+</span></strong><span>crescendo com você!</span></div>
          <a href="/loja" className="home-reference-catalog"><BookOpen />Ver Catálogo<ArrowRight /></a>
        </div>
      </footer>
      <RegistrationLogin open={loginOpen} onOpenChange={setLoginOpen} />
      <Dialog open={benefitsOpen} onOpenChange={setBenefitsOpen}>
        <DialogContent className="w-[calc(100%-1rem)] max-w-[1228px] gap-0 overflow-y-auto border-0 bg-transparent p-0 shadow-none max-h-[94dvh] [&>button]:hidden">
          <DialogTitle className="sr-only">Meus benefícios Juntos+</DialogTitle>
          <DialogDescription className="sr-only">Conheça os benefícios do Juntos+: freezers expositores, mesas com cadeiras, banner promocional e fachada para seu comércio.</DialogDescription>
          <div className="relative">
            <img src={benefitsImage.url} alt="Conheça os benefícios do Juntos+" className="block h-auto w-full" />
            <button type="button" aria-label="Fechar benefícios" onClick={() => setBenefitsOpen(false)} className="absolute right-[7.4%] top-[3.5%] h-[7%] w-[5%] min-h-8 min-w-8 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" />
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
