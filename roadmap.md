# Acesso ao acompanhamento
- [x] Já sou cliente em tela cheia no celular, com as duas partes da arte organizadas verticalmente e campos maiores. Imagem, preenchimento, mostrar/ocultar senha e fechamento conferidos em sete tamanhos; mensagem de credenciais incorretas conferida com resposta simulada, sem usar contas reais.
- [x] Já sou cliente, criação de senha no cadastro e acompanhamento privado com CPF e senha implementados, sem perfil adicional ou e-mail. Credenciais protegidas por RLS conferidas; senha incorreta e chave inválida recusadas no serviço real. Entrada válida, recarga e aprovação conferidas com respostas simuladas.
- [ ] Repetir cadastro completo com criação de senha, entrada válida e aprovação reais com uma conta de teste autorizada; não usar dados ou senhas de clientes existentes.

# Conferência final do cadastro
- [x] Tela em análise ocupa toda a altura sem faixa inferior ou rolagem horizontal em nove tamanhos; dados maiores e botões de início e suporte alinhados.
- [x] Página inicial: Já sou cliente, Meus Benefícios, Realizar Cadastro, retorno ao site e Ver Catálogo conferidos no celular e computador; categoria e Finalizar cadastro conferidos em quatro tamanhos.
- [x] 35 testes de regras, três testes de referência do catálogo e teste de preços/carrinho com valores de referência passaram. Teste antigo do catálogo atualizado para a entrada atual e dados simulados, sem modificar preços reais.

# Página inicial
- [x] Concluir a conferência do cadastro ampliado em oito tamanhos, incluindo 392 × 685; categoria e botão Finalizar visíveis, sem rolagem horizontal, com campo Cidade alinhado à Categoria. Em telas muito compridas, manter a proporção da arte sem cortar os campos.
- [x] Tela em análise com arte original e dados reais; categoria e acompanhamento privado salvos. Cadastro real, recarga e bloqueio de aprovação anônima conferidos; troca após aprovação testada com respostas simuladas em três tamanhos.
- [ ] Repetir aprovação real pelo painel com conta administrativa; a sessão disponível não possui essa permissão.
- [x] Concluir a abertura da arte original em Meus Benefícios e conferir no computador e celular.
- [x] Trocar o cadastro pela arte original completa, com campos e envio preservados; alinhamento, escolha de categoria, foto e envio simulado conferidos no computador, tablet e celular. A categoria é salva no fluxo de conclusão do cadastro.
- [x] Reproduzir a referência enviada com cabeçalho, banner fotográfico, benefícios, três etapas e rodapé; cadastro, catálogo, área do cliente, WhatsApp e menu móvel testados, sem alterar as regras da loja.

# Área do cliente
- [x] Ajustar a validação do comodato ao modelo enviado: faixa clara com celular, selo vermelho, mensagem curta e botão destacado; aviso completo preservado em detalhes expansíveis.
- [x] Recriar o visual pela foto enviada: cabeçalho vermelho Juntos+, fundo escuro, imagens nos atalhos e pedidos preservados; código real, celular, computador e abertura do catálogo conferidos.

# Loja
- [x] Corrigir produtos com preço zero que apareciam à venda, bloquear fechamento com item indisponível sem impedir sua remoção, alinhar o cadastro de preços no admin e atualizar os testes antigos do catálogo; páginas públicas, filtros, carrinho e janelas conferidos no computador e celular.
- [x] Trocar o ícone de balão de conversa do atalho "Falar com a distribuidora" na área do cliente pelo logo oficial do WhatsApp (branco sobre o quadrado verde); conferido no computador e no celular com código real.
- [x] Área do cliente mais realista e profissional: topo grafite, quadros brancos, vermelho nas ações, dourado só nos níveis e botões com número, explicação, seta e profundidade; computador, celular, catálogo, filtros, atualização e pedido conferidos sem erros.
- [x] Comodato: tirei "Aplicativo para Android"; admin valida o comodato por cliente (Códigos de compra); validado some o bloco da área dele e libera a compra de ativação (pedido mínimo R$ 200,00 no primeiro pedido; sem validação não fecha pedido). Conferido na tela com cliente de teste (apagado) e no servidor.
- [x] Adicionar Validação Comodato na área do cliente e aba própria no admin para enviar APK; envio, releitura, download real, celular, bloqueio de cliente desativado e remoção conferidos com conta temporária; arquivos e cliente de teste removidos.
- [x] Deixar claro na área do cliente o que é botão: cada atalho ganhou selo "Botão" + pílula com a ação ("Abrir catálogo", "Pagar agora", "Chamar no WhatsApp"), aviso de que os três quadros de números não são botões, filtros e "Ver todos os produtos" com cara de botão, e explicação na janela de pagar; conferido no celular e no computador com código real e pedido de teste (apagado depois).
- [x] Cliente que entra com o próprio código cai na Área do comerciante; "Fazer meu primeiro pedido" leva ao catálogo; conferido no celular e no computador com código real e teste automatizado.
- [x] Separar as configurações de pagamento do catálogo em uma seção Pagamentos no menu do admin; compilação conferida. Verificação na tela bloqueada porque a sessão disponível não tem permissão administrativa.
- [ ] Adicionar Red Bull da nova foto sem duplicar variantes existentes, com fotos nítidas e conferência no catálogo.
- [ ] Aplicar preços de revenda nos Red Bull novos — aguardando valores e quantidade por caixa informados pelo usuário.
- [x] Ajustar foto e botões fixos da home em celulares pequenos, telas deitadas e tablets; foto sem corte e dois destinos conferidos em dez tamanhos de tela.
- [x] Produtos sem preço aparecem como "Produto indisponível no momento", sem botões Adicionar/Pagar; conferido na loja com código de acesso (157 cards: 67 indisponíveis, 90 com preço) e teste automatizado.
- [x] Adicionar 78 bebidas da nova imagem, com fotos individuais recortadas da referência, sem duplicar os seis itens já cadastrados nem alterar preços existentes; conferidos entrada por código, catálogo, carrinho e celular. Volume e fardos não informados ficam a confirmar.
- [x] Baixar a ficha de cada cliente individualmente no monitoramento (botão "Baixar" em cada cadastro), além do arquivo com todos; conferido no admin com download real e conteúdo correto.
- [x] Barra fixa da home só com "Lojista" e "Cadastro", botões finos de 34px (sem botão flutuante de WhatsApp); título e foto livres no celular, cliques conferidos (/loja e /cadastro).
- [x] Trocar "Começar a comprar" por "Acesso Lojista" e destacar os botões fixos no celular: botão principal largo com brilho pulsante e WhatsApp/Cadastro em par abaixo; computador continua com a pilha compacta. Destinos conferidos e texto do rodapé sem ser coberto.

- [x] Destacar Juntos+ no cadastro, incluir foto opcional privada da fachada; envio real, leitura no admin, bloqueio anônimo e celular/computador verificados.

- [x] Criar entrada Juntos+ com imagem original e campos funcionais; gerar código no admin, entrar na loja/carrinho, rejeitar inválidos e revogados, verificar celular sem estouro. Código de teste removido.
- [x] Tela de sucesso do cadastro: foto Juntos+ enviada pelo mestre no topo, com a mensagem de parabéns e a promessa do resultado em 24h embaixo; alinhamento e carregamento da foto conferidos, cadastros de teste apagados.
- [x] Colocar foto enviada no topo do catálogo e adicionar gerenciador independente em Admin → Produtos da loja; exibição no celular/computador e regras de seleção testadas.
- [ ] Conferir salvamento das fotos do catálogo com sessão admin: a conta disponível não tem acesso ao admin.
- [x] Adicionar fotos no admin junto da principal, com carrossel automático; upload múltiplo, salvamento, releitura, troca automática, pausa, ordem e remoção verificados no computador e celular; fotos originais preservadas.
- [x] Cancelar a tag do Google Ads e remover medição e aviso de consentimento associado, preservando pedidos pelo WhatsApp.
- [x] Ampliar somente a foto principal: 714 px em tela de 1280 px e 786 px em tela de 834 px, usando o original de 1600 × 900; proporção e exibição pública verificadas também em tela de 390 px, sem erros.
- [x] Aplicar 73 preços por fardo da lista enviada; conferir todos os valores e quantidades; dois fardos Coca-Cola 350ml totalizam R$ 79,00 no pedido. Itens sem valor informado preservados.
- [x] Permitir trocar a imagem inicial pelo admin; conferir upload, URL, releitura, home pública e restauração; dados originais restaurados.
- [x] Adicionar Pagar nos produtos; conferir Pix copiado, link aberto, quantidades e total no celular/computador; itens sem preço exigem consulta.
- [x] Ampliar catálogo: 59 produtos novos com fotos reais, preservando preços e itens personalizados.
- [x] Conferir 80 itens, fotos públicas, filtros e carrinho dos produtos adicionados; sem erros de execução.
- [ ] Burn da referência: falta uma foto individual verificável e confirmação do volume da embalagem; não substituir por outra marca.
- [x] Deixar os cards de produtos da loja mais profissionais (foto limpa, selo de pedido/indisponível, preço em destaque).
- [x] Conectar botão inicial, loja e aba de produtos do admin.
- [x] Validar cadastro, edição, foto, visibilidade e exclusão de produtos com uma sessão admin.
- [x] Validar carrinho e página no celular e computador.
- [x] Permitir URL de imagem e refinar apresentação do catálogo.
- [x] Configurar Pix, link de pagamento e boleto manualmente no admin e exibir no carrinho.
- [x] Validar edição, preços, carrinho, chave Pix e links com sessão admin; restaurar dados após testes.
- [ ] Alerta de fotos públicas: aguarda aprovação para reconhecer como intencional o acesso apenas às imagens de produtos ativos.
- [x] Corrigir o alerta da foto inicial: removida leitura pública direta; serviço entrega somente a foto escolhida com URL temporária. Exibição pública e bloqueio de caminhos arbitrários verificados; conta atual não permite repetir teste de upload admin.
- [x] Tirar do cartão da home o título "Solicite o seu kit direto no WhatsApp", a frase miúda e o botão de WhatsApp; ficou somente o explicativo "Como funciona o programa".
- [x] Agrandar e destacar as fotos do carrossel da home: moldura em gradiente vermelho com brilho, fundo desfocado da própria foto, contador, setas e pontos; fotos maiores no celular e no computador, sem rolagem lateral.
- [x] Área do cliente com visual de portal premium: cartão realista do lojista, jornada Bronze/Prata/Ouro, atalhos sem cortar texto, atendimento pelo WhatsApp e passo a passo do primeiro pedido.
