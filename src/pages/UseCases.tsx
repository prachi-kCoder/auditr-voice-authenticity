import Header from "@/components/Header";
import UseCaseExplorer from "@/components/usecases/UseCaseExplorer";

const UseCases = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="pt-16">
      <UseCaseExplorer headingLevel={1} />
    </main>
  </div>
);

export default UseCases;
