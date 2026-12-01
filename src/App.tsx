import { useEffect, type ComponentType } from "react";
import { DatasetProvider } from "./components/DatasetContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Layout } from "./components/Layout";
import { FLOW, type RouteId } from "./lib/routes";
import { useHashRoute } from "./lib/useHashRoute";
import { ChallengePage } from "./pages/ChallengePage";
import { ExperimentPage } from "./pages/ExperimentPage";
import { HomePage } from "./pages/HomePage";
import { LearnPage } from "./pages/LearnPage";
import { ResultPage } from "./pages/ResultPage";

const PAGES: Record<RouteId, ComponentType> = {
  beranda: HomePage,
  belajar: LearnPage,
  eksperimen: ExperimentPage,
  tantangan: ChallengePage,
  hasil: ResultPage,
};

export function App() {
  const route = useHashRoute();
  const Page = PAGES[route];

  useEffect(() => {
    const name = FLOW.find((s) => s.id === route)?.name;
    document.title = name ? `${name} | Physics Motion Lab` : "Physics Motion Lab";
  }, [route]);

  return (
    <DatasetProvider>
      <Layout route={route}>
        <ErrorBoundary key={route}>
          <Page />
        </ErrorBoundary>
      </Layout>
    </DatasetProvider>
  );
}
