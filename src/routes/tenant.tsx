import { useEffect, useState } from "react";
import { useParams, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import Index from "./index";

export default function TenantPage() {
  const { code } = useParams({ from: "/u/$code" });
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "notfound" }
    | {
        status: "ok";
        name: string;
        phone: string;
        apkUrl: string | null;
        apkVersion: string | null;
      }
  >({ status: "loading" });

  useEffect(() => {
    let alive = true;
    async function load() {
      const { data, error } = await supabase.rpc("get_tenant_public", { _code: code });
      const row = Array.isArray(data) ? data[0] : null;
      if (!alive) return;
      if (error || !row) {
        setState({ status: "notfound" });
        return;
      }
      let apkUrl: string | null = null;
      if (row.apk_path) {
        const { data: signed } = await supabase.storage
          .from("apks")
          .createSignedUrl(row.apk_path, 60 * 60);
        apkUrl = signed?.signedUrl ?? null;
      }
      setState({
        status: "ok",
        name: row.name,
        phone: row.phone,
        apkUrl,
        apkVersion: row.apk_version,
      });
      document.title = `${row.name} · Coca-Cola`;
    }
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [code]);

  if (state.status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Carregando…</p>
      </div>
    );
  }
  if (state.status === "notfound") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="max-w-md text-center">
          <h1 className="text-4xl font-black text-neutral-900">Link inválido</h1>
          <p className="mt-3 text-neutral-600">
            Este link não existe ou foi desativado.
          </p>
          <Link to="/" className="mt-6 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">
            Ir para o site
          </Link>
        </div>
      </div>
    );
  }
  return (
    <Index
      tenantPhone={state.phone}
      tenantApkUrl={state.apkUrl}
      tenantApkVersion={state.apkVersion}
      tenantName={state.name}
      tenantCode={code}
    />
  );
}
