import { useState, useEffect } from "react";
import { TemplateCard } from "./TemplateCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles, TrendingUp, Heart, Zap } from "lucide-react";

const TEMPLATE_CATEGORIES = [
  { name: "All", icon: Sparkles },
  { name: "Trending", icon: TrendingUp },
  { name: "Popular", icon: Heart },
  { name: "New", icon: Zap },
];

export const TemplateGallery = () => {
  const [activeCategory, setActiveCategory] = useState("All");
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    const { data } = await supabase
      .from("templates")
      .select("*")
      .order("trending", { ascending: false })
      .order("views", { ascending: false });
    
    setTemplates(data || []);
    setLoading(false);
  };

  const filteredTemplates = activeCategory === "All" 
    ? templates 
    : templates.filter(t => t.category === activeCategory);

  return (
    <section className="py-20 px-4">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Section header */}
        <div className="text-center space-y-4 animate-fade-in">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold">
            Explore <span className="bg-gradient-primary bg-clip-text text-transparent">Templates</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover hundreds of AI-powered video templates. Just upload your photo and watch the magic happen.
          </p>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-3 justify-center animate-fade-in-up">
          {TEMPLATE_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Button
                key={category.name}
                variant={category.name === activeCategory ? "gradient" : "glass"}
                size="default"
                className="group"
                onClick={() => setActiveCategory(category.name)}
              >
                <Icon className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                {category.name}
              </Button>
            );
          })}
        </div>

        {/* Templates grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            {filteredTemplates.map((template) => (
              <TemplateCard 
                key={template.id}
                id={template.id}
                title={template.title}
                category={template.category}
                thumbnail={template.thumbnail_url}
                views={template.views?.toString() || "0"}
                trending={template.trending}
                template={template}
              />
            ))}
          </div>
        )}

        {/* Load more */}
        <div className="flex justify-center pt-8">
          <Button variant="glass" size="lg">
            Load More Templates
          </Button>
        </div>
      </div>
    </section>
  );
};
