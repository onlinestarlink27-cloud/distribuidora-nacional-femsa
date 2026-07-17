## O que vou fazer

### 1. Botão flutuante fixo de "Baixar App"
- Adicionar um botão flutuante fixo no canto da tela (junto do WhatsApp mobile que já existe), presente em toda a landing page.
- Na home principal `/`: usa um APK global (novo campo em `site_settings`, chave `default_apk_path`) que o admin sobe uma vez.
- Nas páginas `/u/código`: usa o APK do próprio tenant.
- Se não houver APK configurado, o botão simplesmente não aparece (sem erro).

### 2. Cada usuário com sua conta e painel próprio (`/painel`)
- Adicionar coluna `owner_user_id` na tabela `tenants` (referência ao usuário logado dono do link).
- Criar edge function `admin-create-tenant-user` (chamada só pelo admin) que:
  - Cria a conta de login (email + senha) para o cliente usando a service role.
  - Cria o tenant já vinculado a esse novo `owner_user_id`.
- No `/admin`: o formulário passa a pedir também **email e senha** do novo usuário. Ao criar, o admin recebe as credenciais na tela para repassar ao cliente.
- Nova rota `/painel`:
  - O cliente entra com email/senha (mesmo formulário de login do admin, mas simplificado).
  - Vê os dados do tenant dele: link, WhatsApp, APK atual, versão.
  - Pode editar telefone, subir novo APK, mudar versão. **Não** pode mudar o código do link nem mexer em outros tenants.
- RLS: cliente só lê/edita o tenant onde `owner_user_id = auth.uid()`. Admin continua com acesso total.

### 3. Corrigir "não está criando usuários" no admin
- Verificar via query se realmente há falha ou é só cache da versão publicada.
- Confirmar que o role admin da conta `empresaonline43@gmail.com` está ativo (já foi feito em migration anterior, mas revalido).
- Melhorar mensagens de erro para deixar claro qualquer motivo de falha.

### 4. Verificação final antes de entregar
- Rodar Playwright contra o preview: logar como admin, criar um tenant de teste com email/senha, abrir `/painel` naquela conta, editar telefone, abrir o link `/u/código` e confirmar que atualiza em tempo real.
- Verificar que botão flutuante aparece.
- Reportar screenshots e status.

## Detalhes técnicos

- Migration:
  - `ALTER TABLE tenants ADD COLUMN owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL`
  - Novas policies: tenant owner faz `SELECT`/`UPDATE` de linhas onde `owner_user_id = auth.uid()`.
  - Inserção continua só pelo admin (via edge function com service role, para também criar o auth user).
- Edge function `admin-create-tenant-user`:
  - Valida chamador é admin (JWT + `has_role`).
  - `auth.admin.createUser({ email, password, email_confirm: true })`.
  - Insere tenant vinculado.
- Nova rota `/painel` (arquivo `src/routes/painel.tsx`) + registro no `src/router.tsx`.
- Botão flutuante: componente inline em `index.tsx`, `position: fixed`, canto inferior direito, escondido no scroll pra não sobrepor o botão WhatsApp mobile já existente (ou empilhado acima dele).

Depois da sua aprovação, executo tudo e devolvo com os testes rodados.