import { Upload, Link as LinkIcon, PlayCircle } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Upload,
    title: "Upload Your PDF",
    description: "Create a room and upload any PDF up to 50MB. Your document is stored securely.",
  },
  {
    number: "02",
    icon: LinkIcon,
    title: "Share the Link",
    description: "Invite your group with a simple link. They can join instantly—no account required to view.",
  },
  {
    number: "03",
    icon: PlayCircle,
    title: "Read Together",
    description: "Start reading. Everyone follows along as you scroll, chat, and discuss in real-time.",
  },
];

export const HowItWorks = () => {
  return (
    <section className="py-24 bg-background">
      <div className="container max-w-5xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-sm font-medium text-primary uppercase tracking-wider">How It Works</span>
          <h2 className="font-serif text-3xl md:text-4xl font-semibold text-foreground mt-3 mb-4">
            Three Steps to Shared Reading
          </h2>
          <p className="text-muted-foreground text-lg">
            Simple enough for a quick meeting, powerful enough for a semester-long study group.
          </p>
        </div>
        
        {/* Steps */}
        <div className="relative">
          {/* Connecting line */}
          <div className="hidden lg:block absolute top-1/2 left-[15%] right-[15%] h-px bg-border -translate-y-1/2" />
          
          <div className="grid lg:grid-cols-3 gap-12 lg:gap-8">
            {steps.map((step, index) => (
              <div key={step.number} className="relative text-center">
                {/* Step number circle */}
                <div className="relative z-10 w-20 h-20 rounded-full bg-secondary border-4 border-background flex items-center justify-center mx-auto mb-6 shadow-elegant">
                  <step.icon className="w-8 h-8 text-primary" />
                </div>
                
                {/* Step number */}
                <span className="inline-block text-xs font-semibold text-primary tracking-widest mb-2">
                  STEP {step.number}
                </span>
                
                <h3 className="font-serif text-xl font-medium text-foreground mb-3">
                  {step.title}
                </h3>
                
                <p className="text-muted-foreground leading-relaxed max-w-xs mx-auto">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
