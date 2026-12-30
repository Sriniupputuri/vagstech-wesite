import HeroSection from "@/components/home/HeroSection";
import GamesShowcase from "@/components/home/GamesShowcase";
import ServicesSection from "@/components/home/ServicesSection";
// import StatsSection from "@/components/home/StatsSection";

export default function HomeV1() {
  return (
    <div>
      <HeroSection />
      <GamesShowcase />
      <ServicesSection />
      {/* <StatsSection /> */}
    </div>
  );
}
