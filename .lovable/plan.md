
## O que vou fazer

### 1. Redesign dos painéis `/admin` e `/painel` (tema dark premium)
Refazer o visual mantendo 100% da lógica atual (login, criação de tenants, upload de APK, edição, realtime, edge function). Só muda a camada de apresentação.

- **Fundo dark**: gradiente escuro (`#0a0a0f` → `#12121a`) com blobs coloridos desfocados animados (blur + pulse) ao fundo.
- **Cards coloridos animados**: cada card de tenant/seção com borda gradiente (vermelho Coca → âmbar → magenta), glow no hover, leve `translateY` e transição suave. Animação de entrada `fade+slide` escalonada.
- **Header sticky** com logo, email do usuário e botão sair em pill.
- **Formulários** em cards glassmorphism (`backdrop-blur`, borda sutil branca/10, inputs escuros com foco vermelho).
- **Badges de status** (Ativo/Inativo) coloridos, botões primários com gradiente vermelho e sombra glow.
- **Mensagens de sucesso/erro** em toast-card animado com ícone.
- Tipografia display para títulos, mono para códigos/links.
- Mantém 100% responsivo.

Arquivos: `src/routes/admin.tsx`, `src/routes/painel.tsx`, e algumas keyframes/utilities em `src/styles.css` (blob, glow, gradient-border).

### 2. Fullscreen automático no mobile (site público)
No `src/routes/index.tsx` e `src/routes/tenant.tsx`, adicionar:
- Meta tags PWA-like no `index.html`: `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`, `theme-color`.
- Hook que, ao detectar mobile + primeira interação do usuário (toque na tela), chama `document.documentElement.requestFullscreen()` automaticamente. Navegadores móveis exigem gesto do usuário — não dá pra abrir fullscreen "no load puro", então disparo no primeiro `touchstart`/`click` (transparente pro usuário).
- Fallback silencioso se o browser recusar (ex.: iOS Safari não suporta Fullscreen API — nesse caso as meta tags PWA já dão efeito de tela cheia quando o site é adicionado à home).

### 3. Verificação completa do sistema
Rodar, antes de entregar:
- `tsgo` (typecheck) + build para garantir 0 erros.
- Checar via `supabase--read_query` que RLS de `tenants`, storage `apks` e `has_role` estão ok.
- Testar via Playwright headless: abrir `/`, `/admin` (login com `empresaonline43@gmail.com`), criar tenant fake, abrir `/u/<code>`, clicar no botão BaixarApp e conferir que baixa (status 200). Screenshots em cada passo.
- Confirmar meta tags e comportamento fullscreen no viewport mobile.

### O que NÃO vou mexer
- Lógica de auth, edge function, migrations de dados, schema do banco.
- Landing page pública (só adiciono o hook de fullscreen + meta tags).
- Cores/branding do site público — o redesign dark é só nos painéis admin/painel.

## Detalhes técnicos

- Animações via CSS puro (keyframes já existem no `styles.css`, adiciono `blob-float`, `glow-pulse`, `card-in`).
- Tokens semânticos: adiciono `--panel-bg`, `--panel-card`, `--panel-border`, `--panel-glow` no `:root` (ou escopados em `.panel-dark`) pra não vazar dark no site público.
- Fullscreen API: `element.requestFullscreen({ navigationUI: 'hide' })` com try/catch.
- Meta tags novas ficam no `index.html` — seguras, não afetam SEO.

Confirma que posso seguir?
