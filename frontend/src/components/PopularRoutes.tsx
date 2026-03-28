// src/components/PopularRoutes.tsx
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import lacAssalImg  from "@/assets/lac-assal.jpg";
import dikhilImg    from "@/assets/dikhil.jpg";
import tadjourahImg from "@/assets/tadjourah.jpg";
import obockImg     from "@/assets/obock.jpg";

const routes = [
  { image: lacAssalImg,  from: "Djibouti-ville", to: "Lac Assal",  price: "Dès 1 500 FDJ" },
  { image: dikhilImg,    from: "Djibouti-ville", to: "Dikhil",     price: "Dès 1 000 FDJ" },
  { image: tadjourahImg, from: "Djibouti-ville", to: "Tadjourah",  price: "Dès 2 000 FDJ" },
  { image: obockImg,     from: "Djibouti-ville", to: "Obock",      price: "Dès 2 500 FDJ" },
];

const PopularRoutes = () => {
  const navigate    = useNavigate();
  const scrollRef   = useRef<HTMLDivElement>(null);
  const [canLeft,  setCanLeft]  = useState(false);
  const [canRight, setCanRight] = useState(true);

  const today = new Date().toISOString().split("T")[0];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 10);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -340 : 340, behavior: "smooth" });
  };

  const handleRouteClick = (route: typeof routes[0]) => {
    const params = new URLSearchParams({
      from:  route.from,
      to:    route.to,
      date:  today,
      seats: "1",
    });
    navigate(`/search?${params.toString()}`);
  };

  return (
    <section className="bg-background py-10 px-4">
      <div className="max-w-7xl mx-auto">

        {/* Titre */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            Les meilleurs trajets à Djibouti
          </h2>
          {/* Flèches navigation — visibles uniquement si on peut scroller */}
          <div className="hidden md:flex gap-2">
            <button
              onClick={() => scroll("left")}
              disabled={!canLeft}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${
                canLeft
                  ? "border-foreground text-foreground hover:bg-secondary"
                  : "border-border text-muted-foreground opacity-40 cursor-not-allowed"
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => scroll("right")}
              disabled={!canRight}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${
                canRight
                  ? "border-foreground text-foreground hover:bg-secondary"
                  : "border-border text-muted-foreground opacity-40 cursor-not-allowed"
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Carousel horizontal */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-4 overflow-x-auto scroll-smooth pb-4 snap-x snap-mandatory"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {routes.map((route, i) => (
            <div
              key={i}
              onClick={() => handleRouteClick(route)}
              className="shrink-0 w-[320px] snap-start cursor-pointer group"
            >
              {/* Infos trajet AU-DESSUS de l'image — comme BlaBlaCar */}
              <div className="px-1 pb-3">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center mt-0.5">
                    <div className="w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
                    <div className="w-0.5 h-5 bg-foreground/40" />
                    <div className="w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground leading-tight">{route.from}</p>
                    <p className="font-semibold text-foreground leading-tight mt-1">{route.to}</p>
                  </div>
                </div>
                <div className="mt-2 ml-5">
                  <span className="inline-block bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                    {route.price}
                  </span>
                </div>
              </div>

              {/* Image grande — comme BlaBlaCar */}
              <div className="rounded-2xl overflow-hidden aspect-[4/3]">
                <img
                  src={route.image}
                  alt={`${route.from} → ${route.to}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Indicateurs dots — mobile */}
        <div className="flex justify-center gap-2 mt-4 md:hidden">
          {routes.map((_, i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-border" />
          ))}
        </div>

      </div>
    </section>
  );
};

export default PopularRoutes;