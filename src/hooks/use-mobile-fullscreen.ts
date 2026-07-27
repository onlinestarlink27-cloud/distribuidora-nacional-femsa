import { useEffect } from "react";

/**
 * Coloca o site em tela cheia automaticamente em dispositivos móveis.
 * Navegadores exigem um gesto do usuário para entrar em fullscreen,
 * então disparamos no primeiro toque/clique da sessão (transparente).
 * Em iOS Safari a Fullscreen API não existe — nesse caso as meta tags
 * PWA do index.html cuidam do efeito de tela cheia.
 */
export function useMobileFullscreen() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent) ||
      (window.matchMedia?.("(pointer: coarse)").matches && window.innerWidth < 1024);

    if (!isMobile) return;
    if (sessionStorage.getItem("fs-dismissed") === "1") return;

    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    let done = false;

    const enter = () => {
      if (done) return;
      done = true;
      cleanup();
      try {
        if (document.fullscreenElement) return;
        const req = el.requestFullscreen
          ? el.requestFullscreen({ navigationUI: "hide" } as FullscreenOptions)
          : el.webkitRequestFullscreen?.();
        Promise.resolve(req).catch(() => {
          /* navegador recusou — ignora silenciosamente */
        });
      } catch {
        /* sem suporte — ignora */
      }
    };

    const onExit = () => {
      if (!document.fullscreenElement) sessionStorage.setItem("fs-dismissed", "1");
    };

    function cleanup() {
      window.removeEventListener("touchend", enter);
      window.removeEventListener("click", enter);
    }

    window.addEventListener("touchend", enter, { once: true, passive: true });
    window.addEventListener("click", enter, { once: true });
    document.addEventListener("fullscreenchange", onExit);

    return () => {
      cleanup();
      document.removeEventListener("fullscreenchange", onExit);
    };
  }, []);
}
