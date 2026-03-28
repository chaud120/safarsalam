import Navbar from "@/components/Navbar";
import SearchBar from "@/components/SearchBar";
import PopularRoutes from "@/components/PopularRoutes";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <SearchBar />
      <PopularRoutes />
      <div className="flex-1" />
      <Footer />
    </div>
  );
};

export default Index;
