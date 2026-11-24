import React from "react";
import { PawPrint } from "@phosphor-icons/react";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import {
  Dashboard,
  Reports,
  Pets,
  Operations,
  Applications,
  Medical,
  Shelters,
  UserManagement,
} from "./pages/Pages";

function getPageFromHash(): string {
  const raw = (location.hash || "").replace(/^#/, "").trim();
  if (!raw) return "/";
  return raw.startsWith("/") ? raw : "/" + raw;
}

export default function App() {
  const { user, ready } = useAuth();
  const [page, setPage] = React.useState<string>(getPageFromHash);

  React.useEffect(() => {
    const change = () => setPage(getPageFromHash());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  function navigate(p: string) {
    const target = p.startsWith("/") ? p : "/" + p;
    location.hash = target;
    setPage(target);
  }

  if (!ready) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center gap-3 bg-background text-foreground font-sans">
        <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg animate-bounce">
          <PawPrint className="h-6 w-6" weight="fill" />
        </div>
        <div className="text-base font-bold tracking-tight">
          Paw<span className="text-primary">Rescue</span>
        </div>
        <div className="text-xs text-muted-foreground animate-pulse">
          Loading your workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  let content: React.ReactNode;
  switch (page) {
    case "/reports":
      content = <Reports />;
      break;
    case "/pets":
      content = <Pets />;
      break;
    case "/operations":
      content = ["ADMIN", "VOLUNTEER"].includes(user.role) ? (
        <Operations />
      ) : (
        <Pets />
      );
      break;
    case "/applications":
      content = <Applications />;
      break;
    case "/medical":
      content = ["ADMIN", "VOLUNTEER"].includes(user.role) ? (
        <Medical />
      ) : (
        <Pets />
      );
      break;
    case "/shelters":
      content = ["ADMIN", "VOLUNTEER"].includes(user.role) ? (
        <Shelters />
      ) : (
        <Pets />
      );
      break;
    case "/users":
      content = user.role === "ADMIN" ? <UserManagement /> : <Pets />;
      break;
    default:
      content = user.role === "ADMIN" ? <Dashboard /> : <Pets />;
      break;
  }

  return (
    <Layout page={page} onNavigate={navigate}>
      {content}
    </Layout>
  );
}
