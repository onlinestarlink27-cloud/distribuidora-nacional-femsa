# Botão Excluir nos códigos de compra

## O que muda
- Em **Admin → Códigos de compra**, cada cliente ganha um botão vermelho **Excluir** (ícone de lixeira) ao lado de Ativar/Desativar.
- Ao tocar, aparece uma confirmação: "Excluir o código de [nome]? Os pedidos desse cliente também serão apagados e ele não consegue mais entrar na loja."
- Confirmando: o código some da lista, a entrada do cliente na loja é encerrada, e a foto do cliente e o fundo próprio dele são apagados.
- Aviso: apagar o código também apaga o histórico de pedidos desse cliente. Se quiser só bloquear sem perder os pedidos, continua valendo o botão **Desativar**.

## Detalhes técnicos
- `src/components/store-codes-manager.tsx`: função `remove(c)` com `window.confirm`, `delete().eq("id", c.id)` em `store_access_codes`, depois remove `photo_path`/`background_path` do bucket `customer-photos` e recarrega.
- O banco já permite: a política de admin cobre exclusão, e sessões/pedidos/itens são apagados em cascata. Nenhuma mudança no banco.
- Verificar com Playwright usando um código de teste criado e excluído pela tela.
