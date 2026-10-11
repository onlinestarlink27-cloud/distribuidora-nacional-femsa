# Ampliar a foto principal da página inicial

## O que será ajustado
- Aumentar somente a foto principal que você troca pelo painel admin, dando mais espaço para ela na página inicial.
- Manter a proporção da foto, sem esticar nem cortar seu conteúdo, e equilibrar o espaço com o texto e o formulário ao lado.
- Exibir a imagem na melhor qualidade disponível. Ampliar a exibição não recupera detalhes ausentes em uma foto de baixa resolução; se essa for a limitação, informar a necessidade de um original maior.
- Preservar as outras imagens, os botões, os produtos e todas as funções do site e do painel.

## Detalhes técnicos
- Ajustar a distribuição da seção inicial e os limites de largura da imagem em `src/routes/index.tsx`; atualmente a foto tem limites de 360 px e 520 px conforme a largura da tela.
- Conferir as dimensões da foto atualmente selecionada antes de determinar o tamanho final, sem substituir ou modificar a foto enviada.
- Manter o carregamento pela configuração atual do admin, sem mudanças em permissões ou armazenamento.

## Verificação
- Conferir a página em telas largas e estreitas: foto maior, proporção correta e nenhuma sobreposição com texto, selo ou formulário.
- Confirmar que a foto escolhida no admin continua aparecendo normalmente para visitantes.