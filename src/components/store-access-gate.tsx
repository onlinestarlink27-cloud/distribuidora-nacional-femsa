import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { checkStoreAccess, openStoreAccess, REMEMBERED_CODE_KEY } from "@/lib/store-access";
import entryPhoto from "@/assets/store-entry-hd.jpeg.asset.json";

type GateContent = ReactNode | ((justEntered: boolean) => ReactNode);

export default function StoreAccessGate({ children }: { children: GateContent }) {
  const [allowed, setAllowed] = useState(false);
  const [justEntered, setJustEntered] = useState(false);
  const [checking, setChecking] = useState(true);
  const [code, setCode] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("codigo") ?? localStorage.getItem(REMEMBERED_CODE_KEY) ?? "");
  const [remember, setRemember] = useState(() => !!localStorage.getItem(REMEMBERED_CODE_KEY));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).has("codigo")) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      setChecking(false);
      return;
    }
    checkStoreAccess().then(setAllowed).catch(e => setError(e.message)).finally(() => setChecking(false));
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await openStoreAccess(code);
      if (remember) localStorage.setItem(REMEMBERED_CODE_KEY, code.trim());
      else localStorage.removeItem(REMEMBERED_CODE_KEY);
      setJustEntered(true);
      setAllowed(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }
  if (allowed) return typeof children === "function" ? children(justEntered) : children;
  return <main className="flex min-h-[calc(100svh-3rem)] flex-col items-center justify-center bg-card px-4 py-8 text-card-foreground">
    {checking ? <p role="status">Verificando acesso…</p> : <>
      <form onSubmit={submit} className="store-entry-frame" aria-label="Identificação do cliente">
        <img src={entryPhoto.url} alt="Juntos+. Olá! Antes de começar, você precisa se identificar. País: Brasil." className="block h-auto w-full" width={944} height={1152} />
        <label htmlFor="store-customer-code" className="sr-only">Código do cliente</label>
        <input id="store-customer-code" className="store-entry-code" required maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} />
        <label className="store-entry-remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /><span>Relembrar código do cliente</span></label>
        <Button type="submit" disabled={busy} className="store-entry-continue">{busy ? "Verificando…" : "Continuar"}</Button>
      </form>
      {error && <p role="alert" className="mt-4 max-w-sm text-center text-sm text-destructive">{error}</p>}
      <Link to="/" className="mt-6 text-sm text-muted-foreground underline">Voltar ao início</Link>
    </>}
  </main>;
}