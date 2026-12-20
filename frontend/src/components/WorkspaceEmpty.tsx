import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface WorkspaceEmptyProps {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}

export function WorkspaceEmpty({ icon: Icon, title, description, children }: WorkspaceEmptyProps) {
  return (
    <section className="workspace-empty">
      {Icon && <Icon aria-hidden="true" />}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {children && <div className="workspace-empty-actions">{children}</div>}
    </section>
  );
}
