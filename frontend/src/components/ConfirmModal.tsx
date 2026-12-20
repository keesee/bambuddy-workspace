import { useEffect, useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Card } from './Card';
import { ScrollableModalOverlay } from './ScrollableModalOverlay';
import { Button } from './Button';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  cancelVariant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  cardClassName?: string;
  // Tailwind z-index utility applied to the fixed overlay. Defaults to
  // ``z-50``. Use a higher value (e.g. ``z-[110]``) when this confirm
  // dialog is rendered from inside another modal that uses ``z-[100]`` —
  // without it the confirm dialog sits behind its parent (#1336 follow-up).
  overlayZIndex?: string;
  variant?: 'danger' | 'warning' | 'default';
  isLoading?: boolean;
  loadingText?: string;
  // Disable the confirm button without a loading spinner. Used when an
  // external precondition forbids the action (e.g. #1734 — a related queue
  // item is mid-print, so the archive delete must be blocked at the UI
  // layer too even though the backend will 409 anyway).
  confirmDisabled?: boolean;
  // Optional extra content rendered between the message and the buttons —
  // used for opt-in checkboxes (e.g. the "Also remove from statistics"
  // toggle in the archive delete confirmation, #1343).
  children?: ReactNode;
  // When false, a click on the backdrop and Escape do nothing; only the
  // buttons close it. For a dialog holding typed input (the maintenance
  // reset comment) that a stray click would otherwise throw away.
  dismissible?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmText,
  cancelText,
  cancelVariant,
  cardClassName,
  overlayZIndex,
  variant = 'default',
  isLoading = false,
  loadingText,
  confirmDisabled = false,
  children,
  dismissible = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const messageId = useId();
  const resolvedConfirmText = confirmText ?? t('common.confirm');
  const resolvedCancelText = cancelText ?? t('common.cancel');
  const resolvedLoadingText = loadingText ?? t('common.loading');
  // Close on Escape key (but not while loading, nor when not dismissible)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading && dismissible) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, isLoading, dismissible]);

  const iconColor = variant === 'danger' ? 'text-red-600 dark:text-red-400' : 'text-yellow-600 dark:text-yellow-400';

  return (
    <ScrollableModalOverlay
      zIndexClassName={overlayZIndex}
      className="bg-black/50"
      onClick={isLoading || !dismissible ? undefined : onCancel}
    >
      <Card
        className={`workspace-confirm w-full max-w-md ${cardClassName ?? ''}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <header className="workspace-confirm-heading">
          {variant !== 'default' && <AlertTriangle className={iconColor} aria-hidden="true" />}
          <h3 id={titleId}>{title}</h3>
        </header>
        <div className="workspace-confirm-body">
          <p id={messageId} className="text-bambu-gray text-sm whitespace-pre-line">{message}</p>
          {children && <div className="mt-4">{children}</div>}
        </div>
        <footer className="workspace-confirm-actions">
          <Button variant={cancelVariant ?? 'secondary'} onClick={onCancel} disabled={isLoading}>
            {resolvedCancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            className={variant === 'warning' ? 'bg-yellow-500 hover:bg-yellow-600 text-black' : undefined}
            disabled={isLoading || confirmDisabled}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {resolvedLoadingText}
              </>
            ) : resolvedConfirmText}
          </Button>
        </footer>
      </Card>
    </ScrollableModalOverlay>
  );
}
