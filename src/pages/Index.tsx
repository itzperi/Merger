import { Hero } from "@/components/Hero";
import { TemplateGallery } from "@/components/TemplateGallery";
import { Features } from "@/components/Features";
import { BottomNav } from "@/components/BottomNav";

const Index = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Hero />
      <Features />
      <TemplateGallery />
      <BottomNav />
    </div>
  );
};

export default Index;
