'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export type AsyncState =
  | { status: 'loading'; label?: string }
  | { status: 'error'; message: string; onRetry?: () => void }
  | {
      status: 'empty';
      title: string;
      description?: string;
      actionLabel?: string;
      onAction?: () => void;
    }
  | { status: 'ready' };

export interface AsyncStateViewProps {
  state: AsyncState;
  children?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function AsyncStateView({
  state,
  children,
  compact = false,
  className = '',
}: AsyncStateViewProps) {
  if (state.status === 'ready') {
    return <>{children}</>;
  }

  const paddingClass = compact ? 'px-4 py-6' : 'px-6 py-10';
  const baseClass =
    `flex flex-col items-center justify-center rounded-2xl border text-center ${paddingClass} ${className}`.trim();

  if (state.status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={baseClass}
        style={{
          backgroundColor: 'var(--qp-card-bg)',
          borderColor: 'var(--qp-border)',
          color: 'var(--qp-text)',
        }}
      >
        <div
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border"
          style={{
            backgroundColor: 'var(--qp-accent-soft)',
            borderColor: 'var(--qp-accent-border)',
            color: 'var(--qp-accent)',
          }}
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium" style={{ color: 'var(--qp-text-secondary)' }}>
          {state.label ?? 'Memuatkan...'}
        </p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className={baseClass}
        style={{
          backgroundColor: 'var(--qp-warn-bg)',
          borderColor: 'var(--qp-warn-border)',
          color: 'var(--qp-text)',
        }}
      >
        <div
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border"
          style={{
            backgroundColor: 'var(--qp-card-bg)',
            borderColor: 'var(--qp-warn-border)',
            color: 'var(--qp-warn-text)',
          }}
        >
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="max-w-sm text-sm font-medium leading-relaxed" style={{ color: 'var(--qp-warn-text)' }}>
          {state.message}
        </p>
        {state.onRetry && (
          <button
            type="button"
            onClick={state.onRetry}
            className="qp-press qp-focus-ring mt-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--qp-card-bg)',
              borderColor: 'var(--qp-warn-border)',
              color: 'var(--qp-text)',
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Cuba Semula
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={baseClass}
      style={{
        backgroundColor: 'var(--qp-card-bg)',
        borderColor: 'var(--qp-border)',
        color: 'var(--qp-text)',
      }}
    >
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border"
        style={{
          backgroundColor: 'var(--qp-surface-subtle)',
          borderColor: 'var(--qp-border)',
          color: 'var(--qp-text-muted)',
        }}
      >
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold" style={{ color: 'var(--qp-text)' }}>
        {state.title}
      </h3>
      {state.description && (
        <p
          className="mt-1.5 max-w-sm text-xs leading-relaxed"
          style={{ color: 'var(--qp-text-muted)' }}
        >
          {state.description}
        </p>
      )}
      {state.actionLabel && state.onAction && (
        <button
          type="button"
          onClick={state.onAction}
          className="qp-press qp-focus-ring mt-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-4 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--qp-accent-soft)',
            borderColor: 'var(--qp-accent-border)',
            color: 'var(--qp-accent)',
          }}
        >
          {state.actionLabel}
        </button>
      )}
    </div>
  );
}

export default AsyncStateView;
