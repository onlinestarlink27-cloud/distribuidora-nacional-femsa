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
      const { data, error } = await supabase
        .from("tenants")
        .select("name,phone,apk_path,apk_version,active")
        .eq("code", code)
        .maybeSingle();
      if (!alive) return;
      if (error || !data || !data.active) {
        setState({ status: "notfound" });
        return;
      }
      let apkUrl: string | null = null;
      if (data.apk_path) {
        const { data: signed } = await supabase.storage
          .from("apks")
          .createSignedUrl(data.apk_path, 60 * 60);
        apkUrl = signed?.signedUrl ?? null;
      }
      setState({
        status: "ok",
        name: data.name,
        phone: data.phone,
        apkUrl,
        apkVersion: data.apk_version,
      });
      document.title = `${data.name} · Coca-Cola`;
    }
    load();
    const channel = supabase
      .channel(`tenant-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tenants", filter: `code=eq.${code}` },
        () => load(),
      )
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(channel);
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
    />
  );
}
