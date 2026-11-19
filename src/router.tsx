import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  Link,
  useRouterState,
} from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import Index from "./routes/index";
import Admin from "./routes/admin";
import TenantPage from "./routes/tenant";
import Painel from "./routes/painel";
import Cadastro from "./routes/cadastro";
import Loja from "./routes/loja";
import Privacidade from "./routes/privacidade";

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-6xl font-black text-neutral-900">404</h1>
        <p className="mt-3 text-neutral-600">Página não encontrada.</p>
        <Link to="/" className="mt-6 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function RootFooter() {
  // The home page floats a fixed action dock at the bottom, so its footer needs room.
  const isHome = useRouterState({ select: (s) => s.location.pathname === "/" });
  return (
    <footer className={cn("relative z-40 border-t border-border bg-card px-4 pt-3 text-center text-xs text-muted-foreground", isHome ? "pb-28" : "pb-3")}>
      <Link to="/privacidade" className="underline">Política de privacidade</Link>
    </footer>
  );
}

const rootRoute = createRootRoute({
  component: () => <><Outlet /><RootFooter /></>,
  notFoundComponent: NotFound,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Index,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: Admin,
});

const painelRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/painel",
  component: Painel,
});

const tenantRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/u/$code",
  component: TenantPage,
});

const cadastroRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/cadastro",
  component: Cadastro,
});

const lojaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/loja", component: Loja });
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: "/privacidade", component: Privacidade });
const routeTree = rootRoute.addChildren([indexRoute, adminRoute, painelRoute, tenantRoute, cadastroRoute, lojaRoute, privacyRoute]);


export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFound,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
