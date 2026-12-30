import "./server";
import { Component, type ReactNode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { Shell } from "@/components/app/shell";
import { Providers } from "@/components/providers";
import { usePathname } from "./router";
import Home from "@/app/page";
import Quiz from "@/app/lancer/page";
import Analysis from "@/app/analyse/page";
import Plans from "@/app/abonnement/page";
import Checkout from "@/app/checkout/page";
import Login from "@/app/connexion/page";
import Transparency from "@/app/transparence/page";
import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import Dashboard from "@/app/app/page";
import Ideas from "@/app/app/idees/page";
import Library from "@/app/app/bibliotheque/page";
import Scripts from "@/app/app/scripts/page";
import Trends from "@/app/app/tendances/page";
import Strategy from "@/app/app/strategie/page";
import Calendar from "@/app/app/calendrier/page";
import Program from "@/app/app/formation/page";
import Mission from "@/app/app/formation/[day]/page";
import Assistant from "@/app/app/assistant/page";
import Settings from "@/app/app/parametres/page";

const OPEN: Record<string, () => ReactNode> = { "/": Home, "/lancer": Quiz, "/analyse": Analysis, "/abonnement": Plans, "/checkout": Checkout, "/connexion": Login, "/transparence": Transparency };
const MEMBER: Record<string, () => ReactNode> = { "/app": Dashboard, "/app/idees": Ideas, "/app/bibliotheque": Library, "/app/scripts": Scripts, "/app/tendances": Trends, "/app/strategie": Strategy, "/app/calendrier": Calendar, "/app/formation": Program, "/app/assistant": Assistant, "/app/parametres": Settings };

class Guard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() { return this.state.error ? <ErrorPage error={this.state.error} reset={() => this.setState({ error: null })} /> : this.props.children; }
}
function App() {
  const path = usePathname(), P = OPEN[path], M = MEMBER[path] ?? (path.startsWith("/app/formation/") ? Mission : null);
  useEffect(() => { if (path === "/" && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return P ? <Guard key={path}><P /></Guard> : M ? <Shell><Guard key={path}><M /></Guard></Shell> : <NotFound />;
}
createRoot(document.getElementById("root")!).render(<Providers><App /></Providers>);
