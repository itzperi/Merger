import { Wand2, Zap, Crown, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Wand2,
    title: "AI-Powered Magic",
    description: "Advanced AI technology transforms your photos into stunning videos instantly",
    gradient: "from-primary to-primary-glow",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Get your AI video ready in seconds, optimized for mobile networks",
    gradient: "from-secondary to-secondary-glow",
  },
  {
    icon: Crown,
    title: "Premium Quality",
    description: "Professional-grade videos with no watermarks, ready to share",
    gradient: "from-primary to-secondary",
  },
  {
    icon: Share2,
    title: "Easy Sharing",
    description: "One-tap share to WhatsApp, Instagram, Facebook and more",
    gradient: "from-secondary to-primary",
  },
];

export const Features = () => {
  return (
    <section className="py-20 px-4">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="text-center space-y-4 animate-fade-in">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold">
            Why Choose <span className="bg-gradient-primary bg-clip-text text-transparent">Merge</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Create professional AI videos with the power of next-gen technology
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in-up">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="group relative overflow-hidden bg-gradient-card backdrop-blur-xl border-border/50 hover:border-primary/50 transition-all duration-300 hover:scale-105 hover:shadow-elegant p-6 space-y-4"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Gradient background on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />
                
                <div className="relative z-10 space-y-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-6 h-6 text-foreground" />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
