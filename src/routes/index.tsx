import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  Gift,
  Headset,
  House,
  MapPin,
  Menu,
  MessageCircle,
  SearchCheck,
  ShoppingCart,
  Snowflake,
  Store,
  UserRound,
  X,
} from "lucide-react";
import cokeScript from "@/assets/coca-cola-script.png";
import kitFreezer from "@/assets/kit-coca.jpg";
import kitMadeira from "@/assets/kit-coca-madeira.jpg";
import mercado from "@/assets/mercearia-coca.jpg";
import restaurante from "@/assets/lanchonete-coca.jpg";
import conveniencia from "@/assets/bar-coca.jpg";
import lanchonete from "@/assets/padaria-coca.jpg";
import heroPhoto from "@/assets/home-comercio-premium.jpg.asset.json";
import bannerPhoto from "@/assets/home-beneficio-banner.jpg.asset.json";
import facadePhoto from "@/assets/home-beneficio-fachada.jpg.asset.json";
import whatsappGlyph from "@/assets/whatsapp-glyph-white-crop.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useMobileFullscreen } from "@/hooks/use-mobile-fullscreen";
import { Button } from "@/components/ui/button";
import { HOME_IMAGE_KEY, loadHomeImage } from "@/lib/home-image";
import HomePhotoCarousel from "@/components/home-photo-carousel";

const NAV = [
  { label: "Início", href: "#top", icon: House },
  { label: "Meus Benefícios", href: "#beneficios", icon: Gift },
  { label: "Catálogo", href: "/loja", icon: BookOpen },
  { label: "Área do Cliente", href: "/loja?area=cliente", icon: UserRound },
  { label: "Fale Conosco", href: "#contato", icon: MessageCircle },
];

const BENEFITS = [
  { title: "Freezer expositor", description: "Mais visibilidade para as bebidas geladas no seu ponto de venda.", image: kitFreezer, icon: Snowflake },
  { title: "Mesas e cadeiras", description: "Um espaço organizado e confortável para os seus clientes.", image: kitMadeira, icon: Store },
  { title: "Banner de divulgação", description: "Comunicação visual para destacar o seu comércio.", image: bannerPhoto.url, icon: ClipboardCheck },
  { title: "Fachada para seu comércio", description: "Uma apresentação mais profissional para o seu ponto.", image: facadePhoto.url, icon: Building2 },
];

const STEPS = [
  { title: "Faça seu cadastro", description: "Preencha os dados do seu comércio e envie as informações solicitadas.", icon: FileCheck2 },
  { title: "Aguarde a análise", description: "Nossa equipe avaliará o cadastro e as condições do seu ponto de venda.", icon: SearchCheck },
  { title: "Acompanhe sua aprovação", description: "Você receberá o retorno da análise e as próximas orientações.", icon: ClipboardCheck },
];

const CASES = [
  { title: "Mercearia & Mercadinho", description: "Organização e visibilidade para a rotina do seu ponto de venda.", image: mercado },
  { title: "Bar & Conveniência", description: "Um ambiente preparado para receber clientes com mais conforto.", image: conveniencia },
  { title: "Lanchonete & Restaurante", description: "Bebidas geladas e uma apresentação alinhada ao seu negócio.", image: restaurante },
  { title: "Padaria & Café", description: "Equipamentos que se integram ao atendimento do dia a dia.", image: lanchonete },
];

const FAQ = [
  { q: "Meu comércio é pequeno. Posso participar?", a: "Sim! Atendemos desde pequenas mercearias e lanchonetes de bairro até grandes redes. O importante é ter um ponto comercial ativo." },
  { q: "Preciso pagar alguma coisa pelos equipamentos?", a: "Não. A mesa de madeira, as cadeiras e o freezer vertical são 100% em comodato. Zero investimento, zero mensalidade." },
  { q: "Quais regiões vocês atendem?", a: "Entrega e instalação em toda a região. Consulte a disponibilidade para o seu endereço direto no WhatsApp." },
  { q: "Quanto tempo demora até receber?", a: "Entregamos e instalamos no mesmo dia da solicitação, dentro da região atendida. Sem espera, sem burocracia." },
  { q: "Preciso vender só Coca-Cola?", a: "Não. Você continua com o mix atual da sua loja. Só pedimos que os produtos Coca-Cola tenham destaque nos equipamentos cedidos." },
  { q: "Como funciona o primeiro mês grátis?", a: "No primeiro mês você não paga absolutamente nada. Recebe a mesa, as cadeiras e o freezer, começa a usar imediatamente e só a partir do mês seguinte precisa manter um pedido mínimo de R$ 200 em mercadoria para o plano continuar ativo." },
  { q: "Qual o prazo de entrega na minha região?", a: "Entrega e instalação no mesmo dia da solicitação em toda a região atendida. Nossa equipe já sai com o kit para o seu ponto assim que o cadastro é aprovado." },
  { q: "Como faço para manter o plano ativo?", a: "Basta realizar um pedido mínimo de R$ 200 em mercadoria da distribuidora por mês, a partir do segundo mês. Enquanto o pedido mensal for mantido, os equipamentos continuam com você sem nenhum custo adicional." },
];

type IndexProps = {
  tenantPhone?: string;
  tenantApkUrl?: string | null;
  tenantApkVersion?: string | null;
  tenantName?: string | null;
  tenantCode?: string | null;
};

export default function Index({ tenantPhone, tenantName, tenantCode }: IndexProps = {}) {
  useMobileFullscreen();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [menuOpen, setMenuOpen] = useState(false);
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
    supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["whatsapp_phone", "whatsapp_phone_intl"])
      .then(({ data }) => {
        if (!alive || !data) return;
        const map = new Map(data.map((row) => [row.key, row.value]));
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
      <header className="home-premium-header">
        <div className="home-header-inner">
          <a href="#top" className="home-brand" aria-label="Distribuidora Nacional Juntos+ — Início">
            <span className="home-brand-name">Distribuidora<br />Nacional</span>
            <span className="home-brand-separator" aria-hidden="true" />
            <img src={cokeScript} alt="Coca-Cola" className="home-brand-coke" />
            <span className="home-brand-juntos">Juntos<span>+</span></span>
          </a>

          <nav id="home-navigation" className={`home-header-nav${menuOpen ? " is-open" : ""}`} aria-label="Navegação principal">
            {NAV.map(item => <a key={item.label} href={item.href} onClick={closeMenu} className="home-nav-link"><item.icon />{item.label}</a>)}
          </nav>

          <div className="home-header-actions">
            <a href={whats} target="_blank" rel="noopener noreferrer" className="home-header-whats" aria-label="Fale pelo WhatsApp">
              <img src={whatsappGlyph.url} alt="" />
              <span>Fale pelo WhatsApp</span>
            </a>
            <button type="button" className="home-menu-toggle" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="home-navigation" onClick={() => setMenuOpen(value => !value)}>
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <section id="top" className="home-premium-hero" aria-labelledby="home-hero-title">
        <HomePhotoCarousel photos={homePhotos} fallback={heroPhoto.url} />
        <div className="home-hero-shade" aria-hidden="true" />
        <div className="home-hero-content">
          <p className="home-hero-kicker"><span /> Distribuidora Nacional · Juntos+</p>
          <h1 id="home-hero-title">Mais vantagens<br />para o seu <span>comércio!</span></h1>
          <p className="home-hero-subtitle">Conheça os benefícios e condições para participar.</p>
          <Button asChild className="home-hero-cta">
            <a href={cadastroHref}><UserRound />Realizar Cadastro<ArrowRight /></a>
          </Button>
          <div className="home-hero-assurances" aria-label="Facilidades do atendimento">
            <span><Check /> Cadastro online</span>
            <span><Headset /> Atendimento humano</span>
          </div>
        </div>
      </section>

      <section id="beneficios" className="home-benefits" aria-labelledby="home-benefits-title">
        <div className="home-section-inner">
          <div className="home-section-heading home-section-heading-split">
            <div>
              <p className="home-section-kicker">Benefícios para o seu comércio</p>
              <h2 id="home-benefits-title">Estrutura para valorizar<br />o seu ponto de venda.</h2>
            </div>
            <p>Equipamentos e materiais com apresentação profissional, conforme análise e disponibilidade.</p>
          </div>
          <div className="home-benefits-grid">
            {BENEFITS.map(item => <article key={item.title} className="home-benefit-card">
              <div className="home-benefit-photo"><img src={item.image} alt={item.title} loading="lazy" /></div>
              <div className="home-benefit-copy">
                <span className="home-benefit-icon"><item.icon /></span>
                <div><h3>{item.title}</h3><p>{item.description}</p></div>
              </div>
            </article>)}
          </div>
        </div>
      </section>

      <section id="como" className="home-steps" aria-labelledby="home-steps-title">
        <div className="home-section-inner">
          <div className="home-section-heading home-section-heading-center">
            <p className="home-section-kicker">É simples começar</p>
            <h2 id="home-steps-title">Como <span>funciona?</span></h2>
            <p>Três etapas para enviar seu cadastro e acompanhar o retorno.</p>
          </div>
          <div className="home-steps-grid">
            {STEPS.map((step, index) => <article key={step.title} className="home-step-card">
              <span className="home-step-number">{index + 1}</span>
              <span className="home-step-icon"><step.icon /></span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              {index < STEPS.length - 1 && <ArrowRight className="home-step-arrow" aria-hidden="true" />}
            </article>)}
          </div>
        </div>
      </section>

      <section id="equipamentos" className="home-business-types" aria-labelledby="home-types-title">
        <div className="home-section-inner">
          <div className="home-section-heading home-section-heading-split">
            <div>
              <p className="home-section-kicker">Para diferentes realidades</p>
              <h2 id="home-types-title">Feito para o seu tipo de comércio.</h2>
            </div>
            <p>Uma apresentação profissional para mercearias, bares, lanchonetes, padarias e outros pontos de venda.</p>
          </div>
          <div className="home-types-grid">
            {CASES.map(item => <article key={item.title} className="home-type-card">
              <img src={item.image} alt={item.title} loading="lazy" />
              <div><h3>{item.title}</h3><p>{item.description}</p></div>
            </article>)}
          </div>
        </div>
      </section>

      <section id="catalogo" className="home-catalog-cta" aria-labelledby="home-catalog-title">
        <div className="home-catalog-inner">
          <div>
            <p className="home-section-kicker">Catálogo do comerciante</p>
            <h2 id="home-catalog-title">Produtos e condições<br />para o seu negócio.</h2>
            <p>Acesse o catálogo completo para consultar os produtos, fotos, preços e informações atuais.</p>
          </div>
          <Button asChild className="home-catalog-button"><a href="/loja"><BookOpen />Ver catálogo completo<ArrowRight /></a></Button>
        </div>
      </section>

      <section id="faq" className="home-faq" aria-labelledby="home-faq-title">
        <div className="home-faq-inner">
          <div className="home-section-heading home-section-heading-center">
            <p className="home-section-kicker">Perguntas frequentes</p>
            <h2 id="home-faq-title">Informações para você decidir com segurança.</h2>
          </div>
          <div className="home-faq-list">
            {FAQ.map((item, index) => <article key={item.q} className={`home-faq-item${openFaq === index ? " is-open" : ""}`}>
              <button type="button" aria-expanded={openFaq === index} aria-controls={`home-faq-answer-${index}`} onClick={() => setOpenFaq(openFaq === index ? null : index)}>
                <span>{item.q}</span><ChevronDown />
              </button>
              {openFaq === index && <div id={`home-faq-answer-${index}`} className="home-faq-answer">{item.a}</div>}
            </article>)}
          </div>
        </div>
      </section>

      <section className="home-contact-cta" aria-labelledby="home-contact-title">
        <div className="home-contact-inner">
          <div>
            <p className="home-section-kicker">Atendimento ao comerciante</p>
            <h2 id="home-contact-title">Converse com a nossa equipe.</h2>
            <p>Tire suas dúvidas sobre cadastro, benefícios e disponibilidade na sua região.</p>
          </div>
          <Button asChild className="home-contact-button"><a href={whats} target="_blank" rel="noopener noreferrer"><img src={whatsappGlyph.url} alt="" />Chamar no WhatsApp<ArrowRight /></a></Button>
        </div>
      </section>

      <footer id="contato" className="home-premium-footer">
        <div className="home-footer-grid">
          <div className="home-footer-item"><Clock3 /><div><h3>Atendimento</h3><p>Segunda a sexta: 8h às 18h</p></div></div>
          <div className="home-footer-item"><MapPin /><div><h3>Cobertura</h3><p>Consulte sua região</p></div></div>
          <div className="home-footer-brand"><img src={cokeScript} alt="Coca-Cola" /><span>Juntos<span>+</span></span></div>
        </div>
        <div className="home-footer-bottom">© {new Date().getFullYear()} · Este site é uma página promocional para parceiros comerciais.</div>
      </footer>

      {createPortal(<div className="home-actions">
        <div className="home-actions-dock">
          <Button asChild className="home-action home-action-buy"><a href="/loja"><ShoppingCart />Lojista</a></Button>
          <span className="home-actions-sep" aria-hidden="true" />
          <Button asChild variant="outline" className="home-action home-action-signup"><a href={cadastroHref}><UserRound />Cadastro</a></Button>
        </div>
      </div>, document.body)}
    </main>
  );
}
