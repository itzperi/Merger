import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Sparkles, TrendingUp } from "lucide-react";
import { TemplateUsageDialog } from "./TemplateUsageDialog";
import type { Tables } from "@/integrations/supabase/types";

type Template = Tables<'templates'>;

interface TemplateCardProps {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  views: string;
  trending?: boolean;
  template?: Template;
}

export const TemplateCard = ({ id, title, category, thumbnail, views, trending, template }: TemplateCardProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <Card className="group relative overflow-hidden bg-gradient-card backdrop-blur-xl border-border/50 hover:border-primary/50 transition-all duration-300 hover:scale-105 hover:shadow-elegant cursor-pointer">
      {/* Thumbnail */}
      <div className="relative aspect-[9/16] overflow-hidden bg-muted">
        <img 
          src={thumbnail} 
          alt={title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute bottom-4 left-4 right-4 space-y-3">
            <Button 
              variant="gradient" 
              size="sm" 
              className="w-full"
              onClick={() => setIsDialogOpen(true)}
            >
              <Play className="w-4 h-4" />
              Use Template
            </Button>
          </div>
        </div>

        {/* Trending badge */}
        {trending && (
          <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-gradient-primary text-xs font-semibold flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Trending
          </div>
        )}

        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-16 h-16 rounded-full bg-primary/20 backdrop-blur-xl border border-primary/50 flex items-center justify-center">
            <Play className="w-8 h-8 text-primary fill-primary" />
          </div>
        </div>
      </div>

      {/* Card content */}
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground truncate">{title}</h3>
            <p className="text-sm text-muted-foreground">{category}</p>
          </div>
          <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{views} uses</span>
          <span className="text-primary">Free</span>
        </div>
      </div>

      {/* Template Usage Dialog */}
      <TemplateUsageDialog
        template={template}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onJobCreated={(jobId) => {
          console.log('Job created:', jobId);
          // You can add navigation or other actions here
        }}
      />
    </Card>
  );
};
