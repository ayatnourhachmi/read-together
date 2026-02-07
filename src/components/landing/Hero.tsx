import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, ArrowRight } from "lucide-react";

export const Hero = () => {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background-soft" />
      
      {/* Decorative elements */}
      <div className="absolute top-20 right-[15%] w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-[10%] w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      
      <div className="relative z-10 container max-w-5xl mx-auto px-6 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary border border-border mb-8 animate-fade-in">
          <BookOpen className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-secondary-foreground">Collaborative Reading Reimagined</span>
        </div>
        
        {/* Main heading */}
        <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-semibold text-foreground mb-6 animate-fade-in-up leading-tight">
          Read Together,
          <br />
          <span className="text-gradient">Stay Connected</span>
        </h1>
        
        {/* Subheading */}
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
          A luxury reading room where groups explore PDFs in perfect sync. 
          Share the page, share the moment—with live chat and seamless control.
        </p>
        
        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
          <Link to="/auth">
            <Button variant="hero" size="xl" className="group">
              Start Reading
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link to="/auth?mode=signup">
            <Button variant="hero-outline" size="xl">
              <Users className="w-5 h-5" />
              Create a Room
            </Button>
          </Link>
        </div>
        
        {/* Social proof */}
        <div className="mt-16 pt-10 border-t border-border/50 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
          <p className="text-sm text-muted-foreground mb-4">Trusted by book clubs and study groups worldwide</p>
          <div className="flex items-center justify-center gap-8 text-muted-foreground/60">
            <div className="text-center">
              <p className="text-2xl font-serif font-semibold text-foreground">10K+</p>
              <p className="text-xs">Active Readers</p>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="text-center">
              <p className="text-2xl font-serif font-semibold text-foreground">50K+</p>
              <p className="text-xs">Reading Sessions</p>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="text-center">
              <p className="text-2xl font-serif font-semibold text-foreground">4.9★</p>
              <p className="text-xs">User Rating</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
