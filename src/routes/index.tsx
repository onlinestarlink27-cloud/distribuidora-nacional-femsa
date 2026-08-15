import { useEffect, useState } from "react";
import kit from "@/assets/kit-coca-madeira.jpg";
import cokeLogo from "@/assets/coke-logo.svg";
import cokeScript from "@/assets/coca-cola-script.png";
import mercado from "@/assets/mercearia-coca.jpg";
import restaurante from "@/assets/lanchonete-coca.jpg";
import conveniencia from "@/assets/bar-coca.jpg";
import lanchonete from "@/assets/padaria-coca.jpg";
import { supabase } from "@/integrations/supabase/client";
import { useMobileFullscreen } from "@/hooks/use-mobile-fullscreen";

const RED = "#C8102E";
const RED_DARK = "#7A0A1C";

const NAV = [
  { l: "Benefícios", h: "#beneficios" },
  { l: "Como Funciona", h: "#como" },
  { l: "Equipamentos", h: "#equipamentos" },
  { l: "Perguntas", h: "#faq" },
  { l: "Contato", h: "#contato" },
];

const BENEFITS = [
  { t: "Bebida gelada vende sozinha", s: "Freezer vertical na altura do olhar aumenta o giro de bebida em qualquer ponto." },
  { t: "Sem investimento nenhum", s: "Comodato oficial Coca-Cola: você não paga pelos móveis nem pelo freezer." },
  { t: "Instalação rápida", s: "Cadastro aprovado, nossa equipe agenda a entrega e monta tudo dentro da sua loja." },
  { t: "Serve pro seu tipo de ponto", s: "Mercearia, bar, lanchonete, padaria, conveniência. Se vende bebida, serve." },
];

const BAR = [
  { t: "Mesa + 4 cadeiras", s: "Madeira maciça com a marca Coca-Cola. Cliente senta, conversa e pede mais uma." },
  { t: "Freezer vertical", s: "Vitrine iluminada na altura do olhar. Bebida gelada, sempre à mostra." },
  { t: "Fachada que chama", s: "A marca Coca-Cola na sua loja é vitrine que trabalha 24 horas por dia." },
  { t: "Comodato oficial", s: "Contrato direto com o sistema Coca-Cola. Simples, transparente, sem letra miúda." },
];

const STEPS = [
  { t: "Fale com o consultor", s: "Atendimento humano no WhatsApp. Tira dúvida, explica tudo e libera o cadastro." },
  { t: "Cadastro simples", s: "Aceitamos CPF, MEI ou CNPJ. Uma foto do ponto e pronto. Sem análise de crédito." },
  { t: "Entrega no mesmo dia", s: "Solicitou hoje, chega hoje. Nossa equipe leva, monta e organiza tudo dentro da sua loja." },
  { t: "Comece a vender mais", s: "Ponto ativo, bebida gelada exposta e a força da marca Coca-Cola trabalhando pra você." },
];

const CASES = [
  { t: "Mercearia & Mercadinho", s: "Freezer na entrada aumenta a venda por impulso e o giro de bebida no dia a dia.", img: mercado },
  { t: "Bar & Conveniência", s: "Mesa e cadeiras na frente da loja transformam o ponto em lugar de consumo.", img: conveniencia },
  { t: "Lanchonete & Restaurante", s: "Combo lanche + refrigerante gelado eleva o ticket médio de forma natural.", img: restaurante },
  { t: "Padaria & Café", s: "Cliente que tem onde sentar consome mais e volta com mais frequência.", img: lanchonete },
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

const TESTIMONIALS: { n: string; c: string; t: string; a: number }[] = [
  { n: "Seu Antônio", c: "Mercearia do Toninho · Campina Grande/PB", t: "Pedi de manhã, na parte da tarde já tava tudo montado. Cliente elogia a mesa toda hora.", a: 12 },
  { n: "Dona Marlene", c: "Padaria Pão Quente · Recife/PE", t: "Achei que ia demorar semanas. Chegou no mesmo dia, montado e certinho. Recomendo demais.", a: 5 },
  { n: "Rogério", c: "Bar do Rogê · João Pessoa/PB", t: "Coloquei a mesa na calçada e o movimento dobrou no fim de semana. Vale cada gole.", a: 33 },
  { n: "Fernanda", c: "Conveniência 24h · Natal/RN", t: "Sério, achei que era pegadinha. Não paguei nada e o freezer é lindo, gela rápido.", a: 47 },
  { n: "Wesley", c: "Lanchonete do Wes · Fortaleza/CE", t: "Combo lanche + Coca 2L virou meu carro-chefe. Ticket médio subiu na hora.", a: 15 },
  { n: "Dona Zefa", c: "Mercadinho da Zefa · Caruaru/PE", t: "Meu neto que fez o pedido pelo zap. Menina, chegou no mesmo dia. Impressionante.", a: 21 },
  { n: "Cícero", c: "Adega do Cícero · Maceió/AL", t: "Freezer vertical enche o olho. Cliente entra só pra ver a Coca gelada.", a: 8 },
  { n: "Juliana", c: "Café da Ju · Olinda/PE", t: "A mesa combinou perfeito com a decoração. Ganhei espaço pro pessoal sentar.", a: 44 },
  { n: "Seu Nilton", c: "Boteco do Nilton · Aracaju/SE", t: "Rapaz, atendente foi gente boa demais. Nada de robô. Resolveu tudo no zap mesmo.", a: 60 },
  { n: "Patrícia", c: "Empório da Paty · Salvador/BA", t: "Cadastro rápido só com CPF. Não precisou nem de MEI. Chegou tudo no mesmo dia.", a: 26 },
  { n: "Marcos", c: "Marcão Bebidas · Teresina/PI", t: "Só o vermelho da Coca na frente da loja já mudou o movimento. Sem exagero.", a: 11 },
  { n: "Dona Iracema", c: "Padaria Estrela · São Luís/MA", t: "Meu marido não acreditou que era de graça. Nem eu acreditei. Mas veio direitinho.", a: 36 },
  { n: "Léo", c: "Léo Conveniência · Belém/PA", t: "Vendia 2 caixas de Coca por semana. Depois do freezer, vendo 8. Sem enrolação.", a: 17 },
  { n: "Sandra", c: "Mercadinho da Sandra · Manaus/AM", t: "Achei que ia ter letra miúda escondida. Não tem. Só o pedido mínimo mensal e pronto.", a: 41 },
  { n: "Seu Bento", c: "Bar do Bento · Vitória/ES", t: "72 anos e nunca vi coisa tão prática. Zap, cadastro, entrega. Tudo no mesmo dia.", a: 52 },
  { n: "Rafael", c: "Lanchonete do Rafa · Rio de Janeiro/RJ", t: "Instalaram tudo em uns 40 minutos. Deixaram organizado, sem sujeira. Nota 10.", a: 3 },
  { n: "Camila", c: "Café Camila · Belo Horizonte/MG", t: "Cliente que sentava 5 minutos agora fica 30. Pede mais café, mais Coca, mais tudo.", a: 25 },
  { n: "Dona Vera", c: "Mercearia da Vera · Goiânia/GO", t: "Meu marido dizia que era golpe. Agora ele senta na mesa e toma Coca todo dia.", a: 49 },
  { n: "Edvaldo", c: "Ed Bar · Cuiabá/MT", t: "Fiz o pedido às 10h. Meio dia tava aqui montando. Nunca vi entrega desse jeito.", a: 14 },
  { n: "Larissa", c: "Empório Lari · Curitiba/PR", t: "Achei o freezer bonito demais. Combina com qualquer loja. Cliente comenta toda hora.", a: 32 },
  { n: "Seu Manoel", c: "Botequim do Manoel · Porto Alegre/RS", t: "Sou desconfiado com essas coisa. Mas cumpriram tudo que falaram. Palavra é palavra.", a: 55 },
  { n: "Débora", c: "Padaria Débora · Florianópolis/SC", t: "Atendente me chamou de você e não de senhora. Adorei. Parece conversa com amigo.", a: 42 },
  { n: "Jailson", c: "Jaja Conveniência · Petrolina/PE", t: "Vizinho de loja pediu depois de ver o meu. Já é o terceiro da rua com o kit.", a: 18 },
  { n: "Neide", c: "Mercadinho da Neide · Mossoró/RN", t: "Só com CPF mesmo, sem enrolação. Meu ponto é pequenininho e mesmo assim atenderam.", a: 39 },
  { n: "Tiago", c: "Bar do Tiago · Sousa/PB", t: "Coca gelada na altura do olho é uma jogada suja. Cliente não resiste. Bom demais.", a: 22 },
  { n: "Dona Cida", c: "Padaria Cida · Patos/PB", t: "Achei que era conversa fiada. Vieram no mesmo dia, montaram, foram embora. Pronto.", a: 45 },
  { n: "Alex", c: "Alex Lanches · Feira de Santana/BA", t: "Peguei o kit segunda. Sexta já tinha pago o kit todo em venda extra de refri.", a: 7 },
  { n: "Suzana", c: "Empório Su · Uberlândia/MG", t: "Consultor explicou tudo com paciência. Não empurrou nada. Só o que eu precisava.", a: 29 },
  { n: "Seu Chico", c: "Boteco do Chico · Juazeiro/BA", t: "Botei a mesa na frente e virou ponto de encontro do bairro. Não paro de vender.", a: 58 },
  { n: "Aline", c: "Ali Café · Ribeirão Preto/SP", t: "Sem taxa, sem aluguel, sem pegadinha. Só o pedido mensal e olhe lá. Vale demais.", a: 30 },
];

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d={d} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const I = {
  chart: "M4 20V10m6 10V4m6 16v-7m6 7V8",
  truck: "M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z",
  star: "M12 3l2.5 5.5L20 9.5l-4 4 1 5.5L12 16.5 7 19l1-5.5-4-4 5.5-1L12 3z",
  hands: "M5 12l3-3 3 3m2 0l3-3 3 3M4 15l4 4 4-2 4 2 4-4",
  table: "M3 9h18M5 9v9m14-9v9M3 13h18M8 18v3m8-3v3",
  snow: "M12 2v20M4 6l16 12M4 18L20 6M2 12h20",
  bottle: "M10 2h4v3l1 2v13a2 2 0 01-2 2h-2a2 2 0 01-2-2V7l1-2z",
  badge: "M12 2l2 3 3-1 1 3 3 1-1 3 2 3-3 1-1 3-3-1-2 3-2-3-3 1-1-3-3-1 1-3-2-3 3-1 1-3 3 1z M9 13l2 2 4-4",
  file: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6 M9 15l2 2 4-4",
  clip: "M9 2h6v3H9zM7 5h10v17H7zM10 12l2 2 4-4",
  chatArrow: "M12 3L4 12h5v9h6v-9h5z",
  whats: "M17.5 14.4c-.3-.1-1.7-.9-2-1s-.5-.1-.7.2-.8 1-.9 1.1-.3.2-.6.1-1.2-.5-2.3-1.4c-.9-.7-1.4-1.7-1.6-2s0-.4.1-.5c.1-.1.3-.3.4-.5s.2-.3.3-.5 0-.4 0-.5-.7-1.7-1-2.3c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4s-1.1 1.1-1.1 2.6 1.1 3 1.3 3.2 2.2 3.4 5.4 4.7c.8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.7-.7 2-1.4s.3-1.2.2-1.4c-.1-.2-.3-.3-.6-.4zM12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 5L2 22l5.2-1.3c1.4.8 3.1 1.3 4.8 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2z",
  pin: "M12 22s7-7.5 7-13a7 7 0 10-14 0c0 5.5 7 13 7 13z M12 11a2 2 0 100-4 2 2 0 000 4z",
  clock: "M12 6v6l4 2 M12 22a10 10 0 100-20 10 10 0 000 20z",
  gift: "M20 12v10H4V12 M2 7h20v5H2z M12 22V7 M12 7c-2.5-4-7 0-4 3 M12 7c2.5-4 7 0 4 3",
};

function BenefitIcon({ i }: { i: number }) {
  const map = [I.chart, I.truck, I.star, I.hands];
  return (
    <span className="grid h-14 w-14 place-items-center rounded-full text-white shadow-md" style={{ backgroundColor: RED }}>
      <Icon d={map[i]} className="h-6 w-6" />
    </span>
  );
}

type IndexProps = {
  tenantPhone?: string;
  tenantApkUrl?: string | null;
  tenantApkVersion?: string | null;
  tenantName?: string | null;
  tenantCode?: string | null;
};

export default function Index({ tenantPhone, tenantApkUrl, tenantApkVersion, tenantName, tenantCode }: IndexProps = {}) {
  useMobileFullscreen();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [phone, setPhone] = useState<string>(tenantPhone ?? "5583991296874");
  const [homeApkUrl, setHomeApkUrl] = useState<string | null>(null);
  const [homeApkVersion] = useState<string | null>(null);

  useEffect(() => {
    if (tenantPhone) {
      setPhone(tenantPhone);
      return;
    }
    let alive = true;
    supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["whatsapp_phone", "whatsapp_phone_intl", "default_apk_path"])
      .then(async ({ data }) => {
        if (!alive || !data) return;
        const map = new Map(data.map((r) => [r.key, r.value]));
        const active = map.get("whatsapp_phone") || map.get("whatsapp_phone_intl");
        if (active) setPhone(active);
        const apkPath = map.get("default_apk_path");
        if (apkPath) {
          const { data: signed } = await supabase.storage
            .from("apks")
            .createSignedUrl(apkPath, 60 * 60);
          if (alive && signed?.signedUrl) setHomeApkUrl(signed.signedUrl);
        }
      });
    return () => {
      alive = false;
    };
  }, [tenantPhone]);

  const apkUrl = tenantApkUrl ?? homeApkUrl;
  const apkAvailable = Boolean(apkUrl);
  const apkVersion = tenantApkVersion ?? homeApkVersion;

  const WHATS_MESSAGE = tenantName
    ? `Olá ${tenantName}! Tenho interesse no programa Coca-Cola e gostaria de receber os equipamentos para o meu estabelecimento. Poderia me enviar mais informações, por favor?`
    : "Olá! Tenho interesse no programa Coca-Cola e gostaria de receber os equipamentos para o meu estabelecimento. Poderia me enviar mais informações, por favor?";
  const WHATS = `https://wa.me/${phone}?text=${encodeURIComponent(WHATS_MESSAGE)}`;


  return (
    <main className="min-h-screen bg-white font-sans text-neutral-900 antialiased">
      {/* PROMO RIBBON */}
      <div className="w-full border-b border-neutral-200 bg-white text-neutral-700">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2 text-center text-[11.5px] font-medium sm:text-[12.5px]">
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none"><path d="M5 12l4 4L19 6" stroke={RED} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span>Programa oficial <span className="font-bold text-neutral-900">Coca-Cola</span></span>
          </span>
          <span className="hidden text-neutral-300 sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z" stroke={RED} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="font-bold text-neutral-900">Entrega no mesmo dia</span>
          </span>
          <span className="hidden text-neutral-300 sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none"><path d="M21 12a9 9 0 11-3.5-7.1L21 3v6h-6" stroke={RED} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span>Atendimento humano no WhatsApp</span>
          </span>
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-neutral-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-center px-5 py-3 sm:px-6 sm:py-4 lg:px-10">
          <a href="#top" className="flex items-center">
            <img src={cokeLogo} alt="Coca-Cola" className="h-9 w-auto sm:h-11" />
          </a>
        </div>
      </header>

      {/* HERO */}
      <section id="top" className="relative overflow-hidden bg-white">
        <div className="pointer-events-none absolute inset-y-0 right-0 -z-0 w-1/2 bg-gradient-to-l from-red-50/40 to-transparent" />
        <div className="mx-auto grid max-w-[1400px] items-center gap-8 px-5 py-10 sm:px-6 sm:py-12 lg:grid-cols-[1fr_auto_400px] lg:gap-6 lg:px-10 lg:py-16">
          {/* Left: copy + benefits */}
          <div className="relative z-10 order-2 text-center lg:order-none lg:text-left">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-wider"
              style={{ borderColor: RED, color: RED }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: RED }} />
              Programa oficial Coca-Cola · Comodato
            </span>
            <h1 className="mt-5 font-black leading-[1.08] tracking-tight text-neutral-900 text-[1.75rem] sm:text-[2.5rem] lg:text-[3.5rem]">
              <span className="block">Sua loja com a força da</span>
              <span className="my-2 flex items-center justify-center lg:justify-start">
                <img
                  src={cokeScript}
                  alt="Coca-Cola"
                  className="inline-block h-[1em] w-auto"
                />
              </span>
              <span className="block">vendendo mais bebida.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[520px] text-[14px] leading-relaxed text-neutral-700 sm:text-[16px] lg:mx-0">
              Receba mesa, cadeiras e freezer vertical <span className="font-bold text-neutral-900">instalados no seu ponto de venda</span>, sem investimento.
              <span className="mt-1 block text-neutral-500">Programa de comodato oficial Coca-Cola para lojistas que querem aumentar o giro de bebida e valorizar o ambiente da loja.</span>
            </p>

          </div>

          {/* Center: image with badge */}
          <div className="relative order-1 flex items-center justify-center lg:order-none">
            <img
              src={kit}
              alt="Kit Coca-Cola: mesa e cadeiras de madeira com freezer vertical"
              width={1408}
              height={1200}
              className="h-auto w-full max-w-[360px] object-contain sm:max-w-[520px]"
            />
            <div
              className="absolute left-1 top-1 grid h-20 w-20 place-items-center rounded-full border-[3px] bg-white text-center shadow-xl sm:left-4 sm:top-4 sm:h-32 sm:w-32 lg:h-40 lg:w-40"
              style={{ borderColor: RED }}
            >
              <div className="px-2">
                <div className="mx-auto mb-1 grid h-5 w-5 place-items-center sm:h-8 sm:w-8" style={{ color: RED }}>
                  <Icon d={I.gift} className="h-4 w-4 sm:h-7 sm:w-7" />
                </div>
                <p className="text-[7px] font-black uppercase tracking-wider text-neutral-800 sm:text-[10px]">Você Ganha</p>
                <p className="mt-0.5 text-[7px] font-black uppercase leading-tight sm:mt-1 sm:text-[10px]" style={{ color: RED }}>
                  Mesa + Cadeiras<br />+ Freezer
                </p>
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div
            id="form"
            className="relative z-10 order-3 rounded-2xl border border-neutral-200 bg-white p-5 text-center shadow-[0_20px_60px_-20px_rgba(0,0,0,0.15)] sm:p-6 lg:order-none lg:text-left"
          >
            <p className="text-[18px] font-black leading-tight text-neutral-900 sm:text-[20px]">Solicite o seu kit</p>
            <p className="text-[18px] font-black leading-tight sm:text-[20px]" style={{ color: RED }}>direto no WhatsApp</p>
            <p className="mt-2 text-[13px] text-neutral-500">Atendimento humano. Sem formulário longo, sem robô.</p>
            <a
              href={WHATS}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg py-4 text-[14px] font-black uppercase tracking-wider text-white shadow-md transition hover:brightness-110"
              style={{ backgroundColor: RED }}
            >
              <Icon d={I.whats} className="h-5 w-5" />
              Falar no WhatsApp
            </a>
            {apkUrl && (
              <a
                href={apkUrl}
                download
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-neutral-900 bg-neutral-900 py-4 text-[14px] font-black uppercase tracking-wider text-white shadow-md transition hover:brightness-110"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>
                Baixar App{apkVersion ? ` v${apkVersion}` : ""}
              </a>
            )}
            <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-3 py-2">
                <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" style={{ color: RED }}><path d="M12 8v5l3 2M12 22a10 10 0 100-20 10 10 0 000 20z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                <p className="text-[11px] font-black uppercase tracking-wider text-neutral-700">Como funciona o programa</p>
              </div>
              <ul className="space-y-2 px-3 py-3 text-left text-[11.5px] leading-snug text-neutral-700">
                <li className="flex gap-2">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: RED }}>
                    <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5"><path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>
                  <span><span className="font-black text-neutral-900">1º mês sem custo.</span> Recebe o kit, instala e começa a operar.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: RED }}>
                    <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5"><path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>
                  <span><span className="font-black text-neutral-900">Instalação inclusa.</span> Nossa equipe entrega e monta na sua loja.</span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: RED }}>
                    <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5"><path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>
                  <span><span className="font-black text-neutral-900">A partir do 2º mês:</span> pedido mínimo de R$ 200 em mercadoria para manter o comodato ativo.</span>
                </li>
                <li className="flex gap-2 border-t border-red-100 pt-2">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: RED_DARK }}>
                    <svg viewBox="0 0 24 24" fill="none" className="h-2.5 w-2.5"><path d="M12 8v5l3 2M12 22a10 10 0 100-20 10 10 0 000 20z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                  </span>
                  <span className="font-semibold text-neutral-800">Disponibilidade sujeita à <span className="font-black" style={{ color: RED }}>cobertura da região</span>. Consulte no WhatsApp.</span>
                </li>
              </ul>
            </div>
            <p className="mt-3 text-center text-[11px] text-neutral-400">
              Atendimento humano · Resposta rápida no horário comercial
            </p>
          </div>
        </div>

        {/* O QUE VEM NO KIT */}
        <div id="beneficios" className="border-t border-neutral-200 bg-white">
          <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
            <div className="mb-8 flex items-end justify-between gap-6 sm:mb-12">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-neutral-500">
                  <span className="h-px w-6" style={{ backgroundColor: RED }} />
                  Incluso no comodato
                </div>
                <h2 className="mt-3 text-[24px] font-black leading-[1.05] text-neutral-900 sm:text-[34px]">
                  Tudo que a sua loja precisa <span style={{ color: RED }}>pra vender mais bebida.</span>
                </h2>
              </div>
              <p className="hidden max-w-[260px] text-[13px] leading-relaxed text-neutral-500 sm:block">
                Entrega e instalação por conta da Coca-Cola. Você só recebe e começa a operar.
              </p>
            </div>

            {/* Mobile: horizontal snap carousel · Desktop: 4-col divided row */}
            <div className="-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-4 sm:gap-0 sm:overflow-visible sm:px-0 sm:pb-0 sm:divide-x sm:divide-neutral-200 sm:border-y sm:border-neutral-200">
              {[I.table, I.snow, I.bottle, I.badge].map((d, i) => (
                <article
                  key={i}
                  className="group relative flex w-[68vw] shrink-0 snap-start flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:w-auto sm:shrink sm:rounded-none sm:border-0 sm:p-7"
                >
                  <div className="flex items-baseline justify-start">
                    <span style={{ color: RED }}>
                      <Icon d={d} className="h-7 w-7" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-[15px] font-black leading-tight text-neutral-900 sm:text-[16px]">
                      {BAR[i].t}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-neutral-600">{BAR[i].s}</p>
                  </div>
                  <span
                    aria-hidden
                    className="mt-auto h-px w-8 transition-all duration-300 group-hover:w-16"
                    style={{ backgroundColor: RED }}
                  />
                </article>
              ))}
            </div>

            <p className="mt-5 text-[12px] text-neutral-400 sm:hidden">Arraste para o lado →</p>
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como" className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-neutral-400">Passo a passo</p>
          <h2 className="mt-2 inline-block text-[28px] font-black leading-tight text-neutral-900 sm:text-[36px]">
            Do primeiro contato à instalação<br className="hidden sm:block" /> <span style={{ color: RED }}>em poucos dias.</span>
          </h2>
          <div className="mx-auto mt-2 h-1 w-16 rounded-full" style={{ backgroundColor: RED }} />
        </div>

        <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-14 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.t} className="relative flex w-[75%] shrink-0 snap-center flex-col items-center rounded-2xl border border-neutral-100 bg-white p-5 text-center shadow-sm sm:w-auto sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <div className="relative">
              <div className="grid h-24 w-24 place-items-center rounded-full bg-neutral-100" style={{ color: RED }}>
                  <Icon d={[I.file, I.clip, I.truck, I.chart][i]} className="h-10 w-10" />
                </div>
                <span
                  className="absolute -left-1 -top-1 grid h-8 w-8 place-items-center rounded-full text-[13px] font-black text-white shadow-md"
                  style={{ backgroundColor: RED }}
                >
                  {i + 1}
                </span>
              </div>
              <p className="mt-5 text-[14px] font-black uppercase text-neutral-900">{s.t}</p>
              <p className="mt-2 max-w-[200px] text-[13px] leading-snug text-neutral-500">{s.s}</p>
              {i < STEPS.length - 1 && (
                <span className="pointer-events-none absolute right-[-24px] top-10 hidden text-2xl text-neutral-300 lg:block">→</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* BENEFICIOS PARA O SEU COMERCIO */}
      <section id="equipamentos" className="mx-auto max-w-[1400px] px-6 pb-20 lg:px-10">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-neutral-400">Aplicações no seu ponto</p>
          <h2 className="mt-2 inline-block text-[28px] font-black leading-tight text-neutral-900 sm:text-[36px]">
            Feito pro <span style={{ color: RED }}>seu tipo de comércio</span>.
          </h2>
          <div className="mx-auto mt-2 h-1 w-16 rounded-full" style={{ backgroundColor: RED }} />
        </div>

        <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-12 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
          {CASES.map((c) => (
            <div key={c.t} className="group w-[75%] shrink-0 snap-center overflow-hidden rounded-xl border border-neutral-100 bg-white shadow-sm transition hover:shadow-lg sm:w-auto">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={c.img} alt={c.t} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-5 text-center">
                <p className="text-[13px] font-black uppercase tracking-wide text-neutral-900">{c.t}</p>
                <p className="mt-2 text-[13px] text-neutral-500">{c.s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DEPOIMENTOS */}
      <section className="overflow-hidden bg-white py-20">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-neutral-400">Quem já recebeu</p>
            <h2 className="mt-2 inline-block text-[28px] font-black leading-tight text-neutral-900 sm:text-[36px]">
              Lojistas de verdade, <span style={{ color: RED }}>histórias reais</span>.
            </h2>
            <div className="mx-auto mt-2 h-1 w-16 rounded-full" style={{ backgroundColor: RED }} />
            <p className="mx-auto mt-4 max-w-[560px] text-[14px] leading-relaxed text-neutral-500">
              Comerciantes do Nordeste ao Sul que solicitaram no WhatsApp e receberam o kit no mesmo dia.
            </p>
          </div>
        </div>

        <div className="marquee-mask mt-12 space-y-4">
          {[TESTIMONIALS.slice(0, 15), TESTIMONIALS.slice(15, 30)].map((row, rowIdx) => (
            <div key={rowIdx} className={`marquee-track${rowIdx === 1 ? " reverse" : ""}`}>
              {[...row, ...row].map((t, i) => (
                <article
                  key={`${rowIdx}-${i}`}
                  className="flex w-[300px] shrink-0 flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:w-[340px]"
                >
                  <p className="text-[13.5px] leading-relaxed text-neutral-700">{t.t}</p>
                  <div className="mt-4 flex items-center gap-3 border-t border-neutral-100 pt-3">
                    <img
                      src={`https://i.pravatar.cc/80?img=${t.a}`}
                      alt={t.n}
                      loading="lazy"
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-neutral-900">{t.n}</p>
                      <p className="truncate text-[11.5px] text-neutral-500">{t.c}</p>
                    </div>
                    <div className="ml-auto flex gap-0.5" style={{ color: RED }}>
                      {Array.from({ length: 5 }).map((_, s) => (
                        <svg key={s} viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                          <path d="M12 2l2.9 6.3 6.9.7-5.2 4.7 1.5 6.8L12 17l-6.1 3.5 1.5-6.8L2.2 9l6.9-.7z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-neutral-50 py-20">
        <div className="mx-auto max-w-[900px] px-6 lg:px-10">
          <div className="text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-neutral-400">Perguntas frequentes</p>
            <h2 className="mt-2 inline-block text-[28px] font-black leading-tight text-neutral-900 sm:text-[36px]">
              O que <span style={{ color: RED }}>todo lojista</span> quer saber.
            </h2>
            <div className="mx-auto mt-2 h-1 w-16 rounded-full" style={{ backgroundColor: RED }} />
          </div>
          <div className="mt-10 space-y-3">
            {FAQ.map((f, i) => (
              <div key={f.q} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <span className="text-[15px] font-bold text-neutral-900">{f.q}</span>
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white transition"
                    style={{ backgroundColor: RED, transform: openFaq === i ? "rotate(45deg)" : "none" }}
                  >
                    +
                  </span>
                </button>
                {openFaq === i && (
                  <div className="border-t border-neutral-100 px-6 py-5 text-[14px] leading-relaxed text-neutral-600">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden bg-neutral-950 py-16">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2" style={{ background: `linear-gradient(to left, ${RED}22, transparent)` }} />
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-center gap-6 px-6 text-center text-white lg:flex-row lg:justify-between lg:text-left lg:px-10">
          <div>
            <h3 className="text-[24px] font-black leading-tight sm:text-[32px]">
              Pronto pra receber seu kit Coca-Cola?
            </h3>
            <p className="mt-2 text-[15px] text-white/70">
              Fale com um consultor no WhatsApp e descubra se sua região já está sendo atendida.
            </p>
          </div>
          <div className="flex flex-col items-center gap-3 sm:items-stretch">
            <a
              href={WHATS}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md px-8 py-4 text-[14px] font-black uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
              style={{ backgroundColor: RED }}
            >
              <Icon d={I.whats} className="h-5 w-5" />
              Chamar no WhatsApp
            </a>
            {apkUrl && (
              <a
                href={apkUrl}
                download
                className="inline-flex items-center justify-center gap-2 rounded-md border-2 border-white bg-white px-8 py-4 text-[14px] font-black uppercase tracking-wider text-neutral-900 shadow-lg transition hover:brightness-95"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>
                Baixar App{apkVersion ? ` v${apkVersion}` : ""}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="contato" className="bg-neutral-950 text-white">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-6 px-6 py-8 text-center sm:grid-cols-3 sm:text-left lg:px-10">
          <div className="flex items-center justify-center gap-3 border-white/10 sm:justify-start sm:border-r sm:pr-4">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/30">
              <Icon d={I.clock} className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-black uppercase tracking-wider">Atendimento</p>
              <p className="mt-0.5 text-[13px] text-white/70">Segunda a sexta: 8h às 18h</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 border-white/10 sm:justify-start sm:border-r sm:pr-4">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/30">
              <Icon d={I.pin} className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-black uppercase tracking-wider">Cobertura</p>
              <p className="mt-0.5 text-[13px] text-white/70">Consulte sua região</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 sm:justify-start">
            <img src={cokeScript} alt="Coca-Cola" className="h-6 w-auto brightness-0 invert" />
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-[1400px] px-6 py-4 pb-24 text-center text-[11px] text-white/40 sm:pb-4 lg:px-10">
            © {new Date().getFullYear()} · Este site é uma página promocional para parceiros comerciais.
          </p>
        </div>
      </footer>

      {/* MOBILE STICKY CTA */}
      <a
        href={WHATS}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed inset-x-3 bottom-3 z-50 flex items-center justify-center gap-2 rounded-xl py-4 text-[14px] font-black uppercase tracking-wider text-white shadow-2xl transition active:scale-[0.98] sm:hidden"
        style={{ backgroundColor: RED, boxShadow: "0 10px 30px -5px rgba(227,6,19,0.55)" }}
      >
        <Icon d={I.whats} className="h-5 w-5" />
        Falar no WhatsApp agora
      </a>

      {/* APK — botão vermelho fixo (mobile acima do WhatsApp + desktop canto inferior direito) */}
      <a
        href={apkUrl ?? undefined}
        download={apkAvailable}
        aria-disabled={!apkAvailable}
        onClick={(event) => { if (!apkAvailable) event.preventDefault(); }}
        className={`fixed inset-x-3 bottom-[76px] z-50 flex items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-black uppercase tracking-wider text-white shadow-2xl sm:hidden ${apkAvailable ? "" : "cursor-not-allowed opacity-70"}`}
        style={{ backgroundColor: RED, boxShadow: "0 10px 30px -5px rgba(227,6,19,0.55)" }}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>
        {apkAvailable ? `BaixarApp${apkVersion ? ` v${apkVersion}` : ""}` : "APK indisponível"}
      </a>
      <a
        href={apkUrl ?? undefined}
        download={apkAvailable}
        aria-disabled={!apkAvailable}
        onClick={(event) => { if (!apkAvailable) event.preventDefault(); }}
        className={`fixed bottom-6 right-6 z-50 hidden items-center gap-2 rounded-full px-5 py-3 text-sm font-black uppercase tracking-wider text-white shadow-2xl transition sm:inline-flex ${apkAvailable ? "hover:scale-105" : "cursor-not-allowed opacity-70"}`}
        style={{ backgroundColor: RED, boxShadow: "0 10px 30px -5px rgba(227,6,19,0.55)" }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"/></svg>
        {apkAvailable ? `BaixarApp${apkVersion ? ` v${apkVersion}` : ""}` : "APK indisponível"}
      </a>

    </main>
  );
}