# Foto do cliente, foto de fundo e cards mais profissionais na Área do comerciante

## O que você vai ganhar
1. **Foto do cliente no lugar do "DE"** — no admin, em cada código de cliente (Lojista), botão **Enviar foto do cliente** (logo, fachada ou foto do dono). Ela aparece no quadrado grande da área do cliente e na bolinha do botão **Meus pedidos** no topo. Sem foto, continuam as iniciais.
2. **Foto de fundo do topo** — no admin, nova opção **Fundo da área do cliente**: você escolhe uma foto que aparece atrás do vermelho (com um véu vermelho por cima para o texto continuar legível). Também dá para colocar um fundo específico por cliente; se não tiver, usa o geral. Botão para remover e voltar ao vermelho atual.
3. **Cards mais profissionais**
   - Cartão do lojista vira um cartão "premium" com brilho metálico, chip, código do cliente mascarado (ex.: •••• 1007), nível do cliente (Bronze / Prata / Ouro pelo total comprado) e barra de progresso até o próximo nível.
   - Painel de resumo: números maiores, mini gráfico das compras dos últimos meses no total, separadores finos, ícones com degradê, "A pagar" em destaque quando houver valor pendente.
   - Selos do topo: Cliente verificado, Desde..., e novo selo do nível.
   - Tudo também ajustado para celular.

## Detalhes técnicos
- Migração: colunas `photo_path` e `background_path` em `store_access_codes`; chave `customer_area_background` em `site_settings` (admin-only write).
- Novo bucket privado `customer-photos`; upload só admin (policy `has_role`).
- `get_store_customer_area` não devolve caminhos; nova Edge Function `customer-area-images` valida o token de sessão no servidor e devolve URLs temporárias da foto e do fundo daquele cliente (sem aceitar arquivo escolhido pelo chamador), seguindo o padrão de `home-image-url`.
- Admin: upload/remover em `store-access-codes` manager e no gerenciador de fotos; `customer-area.tsx` e `loja.tsx` (account-pill) usam as URLs; estilos novos em `src/styles.css` com tokens.
- Níveis: Bronze < R$ 1.000, Prata < R$ 5.000, Ouro acima (ajustável) — teste em `order-summary`.
- Verificação com Playwright no computador e celular, com cliente de teste apagado ao final.
