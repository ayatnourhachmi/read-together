import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const CTA = () => {
  return (
    <section className="py-24 bg-primary text-primary-foreground relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-primary-soft/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-primary-soft/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      
      <div className="relative z-10 container max-w-3xl mx-auto px-6 text-center">
        <h2 className="font-serif text-3xl md:text-5xl font-semibold mb-6">
          Start Your Reading Room Today
        </h2>
        <p className="text-primary-foreground/80 text-lg md:text-xl mb-10 max-w-xl mx-auto">
          Join thousands of readers who've discovered the joy of synchronized reading. 
          Free to start, no credit card required.
        </p>
        <Link to="/auth?mode=signup">
          <Button
            size="xl"
            variant="outline"
            className="border-2 border-primary-foreground text-primary-foreground bg-transparent hover:bg-primary-foreground hover:text-primary font-semibold tracking-wide group"
          >
            Create Your First Room
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </Button>
        </Link>
      </div>
    </section>
  );
};
