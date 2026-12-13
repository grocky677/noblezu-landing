import {
  createContext,
  useContext,
  useEffect,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

export type RouteId = "home" | "pricing" | "demo" | "quote" | "login" | "missing";

export function routeFromPath(pathname: string): RouteId {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return "home";
  if (path === "/pricing") return "pricing";
  if (path === "/demo" || path === "/work-with-us") return "demo";
  if (path === "/quote") return "quote";
  if (path === "/login") return "login";
  return "missing";
}

type RouterValue = {
  route: RouteId;
  pathname: string;
  search: string;
  navigate: (href: string) => void;
};

const RouterContext = createContext<RouterValue | null>(null);

function locationKey() {
  return `${window.location.pathname}${window.location.search}`;
}

export function Router({ children }: { children: ReactNode }) {
  const [key, setKey] = useState(locationKey);

  useEffect(() => {
    const onPop = () => setKey(locationKey());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (href: string) => {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) {
      window.location.assign(href);
      return;
    }
    const next = `${url.pathname}${url.search}`;
    const same = next === `${window.location.pathname}${window.location.search}`;
    if (!same) {
      window.history.pushState(null, "", `${next}${url.hash}`);
      setKey(next);
    } else if (url.hash !== window.location.hash) {
      window.history.pushState(null, "", `${next}${url.hash}`);
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (url.hash) {
      window.requestAnimationFrame(() => {
        const node = document.querySelector(url.hash);
        if (node) node.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
        else window.scrollTo(0, 0);
      });
      return;
    }
    window.scrollTo(0, 0);
  };

  const pathname = key.startsWith("/") ? key.split("?")[0] : window.location.pathname;
  const search = key.includes("?") ? key.slice(key.indexOf("?")) : "";
  const value: RouterValue = {
    route: routeFromPath(pathname),
    pathname,
    search,
    navigate,
  };

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  const value = useContext(RouterContext);
  if (!value) throw new Error("useRouter must be used inside Router");
  return value;
}

type LinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  "aria-current"?: "page" | "true" | "false" | undefined;
};

export function RouteLink({ href, className, children, onClick, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (href.startsWith("mailto:") || href.startsWith("tel:") || href.includes(".html")) return;
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        event.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
