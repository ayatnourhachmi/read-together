import { RefreshCw, MessageCircle, Users, Bookmark, Eye, Share2 } from "lucide-react";

const features = [
  {
    icon: RefreshCw,
    title: "Real-Time Sync",
    description: "Everyone sees the same page at the same time. Perfect for guided reading and discussions.",
  },
  {
    icon: Users,
    title: "Seamless Handoff",
    description: "Pass presenter control to any member with one click. Leadership flows naturally.",
  },
  {
    icon: MessageCircle,
    title: "Live Chat",
    description: "Discuss insights without leaving the page. Chat stays with your reading session.",
  },
  {
    icon: Bookmark,
    title: "Resume Reading",
    description: "Pick up exactly where you left off. Your position is saved automatically.",
  },
  {
    icon: Eye,
    title: "Following Mode",
    description: "See who's presenting with clear visual indicators. Never lose track.",
  },
  {
    icon: Share2,
    title: "Easy Sharing",
    description: "Invite anyone with a link. Join a room in seconds, no friction.",
  },
];

export const Features = () => {
  return (
    <section className="py-24 bg-background-soft">
      <div className="container max-w-6xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-serif text-3xl md:text-4xl font-semibold text-foreground mb-4">
            Everything You Need to Read Together
          </h2>
          <p className="text-muted-foreground text-lg">
            Designed for distraction-free collaboration, optimized for long reading sessions.
          </p>
        </div>
        
        {/* Features grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="card-premium p-8 group"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-5 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="w-6 h-6 text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="font-serif text-xl font-medium text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
