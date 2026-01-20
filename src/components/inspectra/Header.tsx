import { Code2, Sparkles } from 'lucide-react';

export function Header() {
  return (
    <header className="text-center mb-12">
      <div className="inline-flex items-center justify-center gap-3 mb-4">
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center shadow-lg shadow-primary/20">
            <Code2 className="w-7 h-7 text-primary-foreground" />
          </div>
          <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-primary animate-pulse-subtle" />
        </div>
      </div>
      <h1 className="text-4xl md:text-5xl font-bold mb-3">
        <span className="gradient-text">InspectraAI</span>
      </h1>
      <p className="text-lg text-muted-foreground max-w-xl mx-auto">
        AI-powered code analysis platform for comprehensive insights and intelligent recommendations
      </p>
    </header>
  );
}
