import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { registrationLogin, registrationTrackingUrl } from "@/lib/registration-login";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import loginArtwork from "@/assets/acesso-ja-sou-cliente.jpeg.asset.json";

export default function RegistrationLogin({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [document, setDocument] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
  return <Dialog open={open} onOpenChange={value => { if (!busy) { setPassword(""); setShowPassword(false); setError(""); onOpenChange(value); } }}>
    <DialogContent className="registration-login-dialog">
      <DialogTitle className="sr-only">Já sou cliente</DialogTitle>
      <DialogDescription className="sr-only">Entre com CPF ou CNPJ e a senha criada no cadastro para acompanhar sua análise. Após a aprovação, você verá a entrada da loja.</DialogDescription>
      <form onSubmit={submit} className="registration-login-artwork" aria-busy={busy}>
        <div className="registration-login-introduction" aria-hidden="true"><img src={loginArtwork.url} alt="" /></div>
        <div className="registration-login-fields">
        <img src={loginArtwork.url} alt="Já sou cliente — Acesse sua conta Juntos+" />
        <input aria-label="CPF ou CNPJ" className="registration-login-document" placeholder="CPF ou CNPJ" autoComplete="username" inputMode="numeric" required maxLength={18} value={document} onChange={e => setDocument(e.target.value)} disabled={busy} />
        <input aria-label="Senha" className="registration-login-password" placeholder="Senha" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={72} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
        <button type="button" className="registration-login-eye" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={busy} />
        <button type="submit" className="registration-login-submit" disabled={busy}><span className="sr-only">{busy ? "Entrando…" : "Acessar minha conta"}</span>{busy && <span className="registration-login-busy" aria-hidden="true">Entrando…</span>}</button>
        </div>
      </form>
      {error && <p role="alert" className="registration-login-error">{error}</p>}
    </DialogContent>
  </Dialog>;
}
