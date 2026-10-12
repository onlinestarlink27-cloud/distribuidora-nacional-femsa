import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CONSENT_KEY, CONSENT_NOTICE, initializeAdvertising, needsConsent, readConsent, saveConsent, syncAdvertising } from "@/lib/ads";

export function AdvertisingConsent() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    initializeAdvertising().then(country => { if (active && needsConsent(country) && !readConsent()) setOpen(true); });
    const changed = (event: StorageEvent) => { if (event.key === CONSENT_KEY) { syncAdvertising(); setOpen(false); } };
    window.addEventListener("storage", changed);
    return () => { active = false; window.removeEventListener("storage", changed); };
  }, []);
  const choose = (accepted: boolean) => {
    if (saveConsent(accepted)) { setOpen(false); setError(""); }
    else setError("Não foi possível salvar sua escolha. A publicidade permanece bloqueada até que a escolha possa ser registrada.");
  };
  return <>
    <div className="relative z-40 flex flex-wrap items-center justify-center gap-3 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
      <a href="/privacidade" className="underline">Política de privacidade</a>
      <Button variant="link" size="sm" onClick={() => setOpen(true)}>Privacidade e cookies</Button>
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85vh] overflow-y-auto rounded-lg">
        <DialogTitle>Privacidade e publicidade</DialogTitle>
        <DialogDescription className="leading-6">{CONSENT_NOTICE}</DialogDescription>
        <a href="/privacidade" className="text-sm text-primary underline">Ler política de privacidade</a>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => choose(false)}>Recusar</Button>
          <Button variant="outline" onClick={() => choose(true)}>Aceitar</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}