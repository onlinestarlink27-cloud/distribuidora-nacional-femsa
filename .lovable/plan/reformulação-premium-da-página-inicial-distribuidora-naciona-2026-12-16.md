# Reformulação premium da página inicial — Distribuidora Nacional Juntos+

## Direção visual
- Reconstruir a página inicial com aparência corporativa e fotográfica, usando a referência como guia de composição, não como uma imagem estática.
- Aplicar vermelho Coca-Cola, preto, branco e cinza, com tipografia Inter bem hierarquizada, espaçamento amplo, bordas discretas e sombras suaves.
- Evitar ilustrações, brilhos exagerados, movimento contínuo e elementos decorativos sem função.
- Não adicionar marcas ou parcerias que aparecem somente na referência e não fazem parte do conteúdo atual.

## Cabeçalho e navegação
- Criar cabeçalho escuro, elegante e fixo, com a identidade Distribuidora Nacional, Juntos+ e Coca-Cola.
- Adicionar os acessos **Início**, **Meus Benefícios**, **Catálogo**, **Área do Cliente** e **Fale Conosco**, com ícones discretos e estados de foco e seleção legíveis.
- **Meus Benefícios** levará à faixa de benefícios da própria página inicial. Na loja, o botão existente continuará abrindo a arte de benefícios atual, sem alterações.
- **Catálogo** abrirá o catálogo existente; **Área do Cliente** abrirá a conta do comerciante quando houver sessão válida, sempre preservando a exigência do código de acesso.
- Manter um botão vermelho discreto para **Fale pelo WhatsApp**, usando o telefone já configurado no admin.
- No celular, usar menu compacto e acessível, sem ocupar excessivamente a tela nem competir com os botões fixos inferiores.

## Banner principal
- Criar composição em largura total com fotografia realista de um pequeno comércio organizado e freezer expositor Coca-Cola, texto à esquerda e véu escuro em degradê para garantir contraste.
- Usar exatamente:
  - Título: **“Mais vantagens para o seu comércio!”**
  - Subtexto: **“Conheça os benefícios e condições para participar.”**
  - Botão principal: **“Realizar Cadastro”**, levando ao formulário atual.
- Preparar uma nova fotografia padrão em alta resolução, com aparência natural e sem textos embutidos; as fotos selecionadas no admin continuarão alimentando esse banner.
- Preservar a galeria da home, suas fotos grandes, navegação e atualização pelo admin. As imagens enviadas continuarão visíveis integralmente, com fundo fotográfico desfocado apenas para preencher as laterais quando necessário.
- Manter movimento somente no carrossel existente, com pausa, controles acessíveis e respeito à preferência de movimento reduzido.

## Benefícios e etapas
- Criar faixa elegante, clara e bem espaçada para quatro benefícios: **Freezer expositor**, **Mesas e cadeiras**, **Banner de divulgação** e **Fachada para seu comércio**.
- Usar fotografias reais ou fotográficas dos equipamentos, com ícones apenas como apoio e sem aparência de ilustração promocional.
- Refazer **Como funciona** com três etapas numeradas: **Faça seu cadastro**, **Aguarde a análise** e **Acompanhe sua aprovação**.
- No celular, empilhar as etapas com leitura confortável; no computador, apresentar as três em uma linha.

## Catálogo e demais seções
- Criar chamada visual elegante para **Ver catálogo completo**, levando à loja existente sem modificar produtos, categorias, fotos, preços, carrinho ou fechamento do pedido.
- Manter a seção de tipos de comércio com fotografias, o FAQ, o contato e o rodapé, alinhando-os à nova identidade.
- Substituir a rolagem infinita de depoimentos e os avatares externos por uma apresentação estática e mais discreta dos tipos de comércio atendidos, eliminando animação e aparência artificial.
- Manter a chamada final de contato e a política de privacidade.

## Funcionalidades preservadas
- Não alterar banco de dados, autenticação, permissões, funções do servidor, armazenamento ou integrações.
- Preservar cadastro, foto da fachada, WhatsApp configurado, códigos de cliente, catálogo, pedidos, pagamentos, validação de comodato, área do cliente e admin.
- Manter os dois botões fixos inferiores **Lojista** e **Cadastro**, sem recriar botão flutuante de WhatsApp.
- Preservar os parâmetros de tenant usados na home e os destinos atuais dos formulários e botões.

## Detalhes técnicos
- Reorganizar principalmente `src/routes/index.tsx`, mantendo a consulta de WhatsApp, `cadastroHref`, o carregamento das fotos da home e as atualizações em tempo real.
- Adaptar `src/components/home-photo-carousel.tsx` para a apresentação fotográfica do banner sem remover seus controles nem sua atualização pelo admin.
- Adicionar estilos específicos da home em `src/styles.css`, usando os tokens existentes em OKLCH e escopo próprio, para não mudar o visual da loja, do admin ou da área do cliente.
- Armazenar novas fotografias como assets CDN e importar seus ponteiros `.asset.json`; não inserir a referência enviada como uma captura estática da página.
- Não criar migrações nem alterar os módulos de produtos, pedidos, pagamentos ou acesso.

## Verificação
- Conferir no computador e em celulares pequenos: cabeçalho, menu móvel, banner, benefícios, etapas, FAQ e rodapé sem cortes, sobreposição ou rolagem lateral.
- Testar todos os acessos do cabeçalho, **Realizar Cadastro**, **Ver catálogo completo**, WhatsApp e os botões fixos **Lojista** e **Cadastro**.
- Confirmar que as fotos escolhidas no admin continuam aparecendo e que a navegação do carrossel funciona com teclado e movimento reduzido.
- Entrar na loja com um código válido e verificar que produtos, preços, carrinho, área do cliente, pagamento e comodato continuam funcionando.
- Rodar os testes existentes e corrigir qualquer erro de compilação antes de concluir.
