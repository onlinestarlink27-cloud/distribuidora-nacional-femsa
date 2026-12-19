import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { registrationLogin, registrationTrackingUrl } from "@/lib/registration-login";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function RegistrationLogin({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [document, setDocument] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    const parsed = registrationLogin.safeParse({ document, password });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("login_registration", { _document: parsed.data.document, _password: parsed.data.password });
      if (error) throw new Error("Não foi possível entrar. Tente novamente.");
      if (!data) throw new Error("CPF ou senha incorretos, ou acompanhamento expirado. Confira os dados ou fale com o suporte.");
      window.location.assign(registrationTrackingUrl(data as { id: string; token: string }));
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={value => { if (!busy) { setPassword(""); setError(""); onOpenChange(value); } }}>
    <DialogContent className="max-w-md rounded-2xl">
      <DialogTitle>Já sou cliente</DialogTitle>
      <DialogDescription>Entre para acompanhar a análise do seu cadastro. Após a aprovação, você verá a entrada da loja.</DialogDescription>
      <form onSubmit={submit} className="grid gap-4">
        <label className="grid gap-2 text-sm font-medium">CPF ou CNPJ<input className="h-12 rounded-lg border border-input bg-background px-3" autoComplete="username" inputMode="numeric" required maxLength={18} value={document} onChange={e => setDocument(e.target.value)} disabled={busy} /></label>
        <label className="grid gap-2 text-sm font-medium">Senha<input className="h-12 rounded-lg border border-input bg-background px-3" type="password" autoComplete="current-password" required maxLength={72} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Entrando…" : "Acompanhar meu cadastro"}</Button>
        <p className="text-xs text-muted-foreground">Use a senha criada ao finalizar seu cadastro. Cadastros antigos sem senha precisam de ajuda da distribuidora. Acompanhamento disponível por 30 dias; não há recuperação por e-mail.</p>
      </form>
    </DialogContent>
  </Dialog>;
}
