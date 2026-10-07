# Loja "Começar a comprar" + catálogo editável no admin

## O que o cliente vai ver
- Na tela inicial, um botão vermelho **"Começar a comprar"** junto aos botões de WhatsApp e Cadastro (celular e computador).
- O botão abre a nova página **Loja** (`/loja`) com:
  - Filtro por categoria: Refrigerantes, Sucos e Águas, Energéticos, Equipamentos (freezer expositor, kit mesa e cadeira), Material de divulgação (banner, placas).
  - Card de cada produto com foto, nome, descrição, preço (opcional) e botão "Adicionar".
  - Carrinho simples; ao finalizar, abre o WhatsApp com a lista de itens e quantidades já escrita.
- Visual no estilo atual da home (vermelho Coca-Cola).

## Produtos já cadastrados de início
Coca-Cola (lata, 600ml, 1L, 2L), Coca-Cola Zero, Fanta Laranja, Fanta Uva, Fanta Guaraná, Sprite, Kuat, Schweppes, Del Valle, Crystal (água), Powerade, Monster, Freezer expositor, Kit mesa e cadeira, Kit mesa de madeira, Banner, Placa de fachada. Fotos dos equipamentos usam as imagens que já existem no projeto; as bebidas recebem imagens geradas.

## No painel admin
Nova aba na lateral **"Produtos da loja"**:
- Lista de todos os produtos com editar, ativar/ocultar e excluir.
- Criar produto: nome, categoria, descrição, preço, foto (upload), ordem de exibição.
- Mudanças aparecem na loja na hora.

Nada mais do site é alterado.

## Detalhes técnicos
- Tabela `products` (name, category, description, price numeric nullable, image_url, sort_order, active) com GRANTs, RLS: leitura pública só de `active = true`; escrita só admin via `has_role`.
- Bucket público `product-images` com upload só para admin.
- Seed com os produtos acima; imagens das bebidas em `src/assets` ou storage.
- Nova rota `/loja` registrada no router; carrinho em estado local; WhatsApp usa `whatsapp_phone` de `site_settings`.
- Nova seção em `src/routes/admin.tsx` na sidebar existente, com Realtime.
