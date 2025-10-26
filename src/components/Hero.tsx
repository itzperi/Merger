import { Button } from "@/components/ui/button";
import { Sparkles, Play } from "lucide-react";
import mergeLogo from "@/assets/merge-logo.png";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

export const Hero = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-4 py-20">
      {/* Animated background gradients */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-card" />
      <div className="absolute top-20 left-10 w-96 h-96 bg-primary/20 rounded-full blur-[100px] animate-float" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] animate-float" style={{ animationDelay: '1s' }} />
      
      <div className="relative z-10 max-w-6xl mx-auto text-center space-y-8">
        {/* Logo */}
        <div className="flex justify-center mb-8 animate-fade-in">
          <img 
            src={mergeLogo} 
            alt="Merge" 
            className="h-20 md:h-28 w-auto animate-glow-pulse"
          />
        </div>

        {/* Hero text */}
        <div className="space-y-6 animate-fade-in-up">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight">
            <span className="bg-gradient-primary bg-clip-text text-transparent">
              Create Magic
            </span>
            <br />
            with AI Video
          </h1>
          
          <p className="text-lg md:text-xl lg:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Transform your photos into stunning AI-powered videos in seconds. 
            Choose from hundreds of templates and let AI do the magic.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <Button 
            variant="gradient" 
            size="xl" 
            className="group"
            onClick={() => navigate(user ? "/editor" : "/auth")}
          >
            <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            Start Creating
          </Button>
          
          {user && (
            <Button 
              variant="glass" 
              size="xl" 
              className="group"
              onClick={() => navigate("/profile")}
            >
              My Videos
            </Button>
          )}
        </div>

        {/* Features badges */}
        <div className="flex flex-wrap gap-3 justify-center pt-12 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          {['AI-Powered', 'Fast & Easy', 'No Watermarks', '500+ Templates'].map((feature) => (
            <div
              key={feature}
              className="px-4 py-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/50 text-sm font-medium hover:border-primary/50 transition-colors cursor-default"
            >
              {feature}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
