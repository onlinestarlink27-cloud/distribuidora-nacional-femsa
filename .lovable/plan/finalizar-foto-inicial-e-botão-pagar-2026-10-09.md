# Finalizar foto inicial e botão Pagar

As opções de trocar a foto em **Admin → Tela inicial** e **Pagar** nos produtos já estão no código. Finalizar a verificação desses dois recursos, corrigindo apenas problemas encontrados neles.

## Conferência e finalização
1. Verificar as configurações salvas e as permissões da foto inicial e dos pagamentos no Lovable Cloud.
2. Com uma sessão admin, testar envio de foto, salvar, reabrir o painel e confirmar a imagem na página inicial. Testar também foto por link e restauração da imagem original.
3. Testar **Pagar** com um produto de preço definido: conferir item, quantidade, total, chave Pix e abertura do link de pagamento configurado. Para produtos sem preço, manter a confirmação pelo WhatsApp antes do pagamento.
4. Corrigir somente falhas desses recursos e conferir a apresentação em telas pequenas e grandes, além de erros de execução.
5. Restaurar os dados originais após testes temporários e atualizar as pendências de verificação como concluídas somente com resultados confirmados.

## Detalhes técnicos
- Manter a resolução da foto em um helper compartilhado, armazenando caminhos de uploads e usando URLs temporárias.
- Conferir que apenas a foto selecionada pode ser lida publicamente e que somente admin altera as configurações.
- Preservar as configurações manuais compartilhadas de Pix e links. Não processar dinheiro nem confirmar pagamento automaticamente.
- Não alterar outras páginas, catálogo, preços ou funcionalidades.

## Entrega
Foto inicial editável pelo admin e botão **Pagar** conferidos de ponta a ponta, com eventuais limitações informadas. Publicação não incluída nesta etapa.