import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface StepCardProps {
  step: number;
  title: string;
  description: string;
  isActive: boolean;
  isCompleted: boolean;
  children: ReactNode;
  className?: string;
}

export function StepCard({
  step,
  title,
  description,
  isActive,
  isCompleted,
  children,
  className,
}: StepCardProps) {
  return (
    <div
      className={cn(
        'relative rounded-xl border bg-card p-6 transition-all duration-300',
        isActive && 'border-primary/50 card-glow',
        isCompleted && 'border-success/30',
        !isActive && !isCompleted && 'border-border opacity-60',
        className
      )}
    >
      <div className="flex items-start gap-4 mb-6">
        <div
          className={cn(
            'step-indicator shrink-0',
            isActive && 'active',
            isCompleted && 'completed'
          )}
        >
          {isCompleted ? <Check className="w-4 h-4" /> : step}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>
      <div className={cn('transition-opacity duration-300', !isActive && !isCompleted && 'pointer-events-none')}>
        {children}
      </div>
    </div>
  );
}
