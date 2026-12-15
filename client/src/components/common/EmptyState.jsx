import { Sparkles } from 'lucide-react';
import { Card } from './Card.jsx';

export function EmptyState({ icon: Icon = Sparkles, title, description, action }) {
  return (
    <Card className="text-center py-10 px-6 bg-mint-50/40 border-dashed border-mint-200">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-forest-900">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Card>
  );
}
