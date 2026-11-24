import React, { type ReactNode } from 'react';
import gsap from 'gsap';
import {
  MagnifyingGlass,
  Plus,
  WarningCircle,
  Heart,
  X,
  Warning,
  Check,
  type Icon
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Table as ShadcnTable,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
} from '@/components/ui/table';
import type { Notice } from '@/types';

export interface PageHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: string | null;
  onAction?: () => void;
  secondaryAction?: string | null;
  onSecondaryAction?: () => void;
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  action,
  onAction,
  secondaryAction,
  onSecondaryAction
}: PageHeadingProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
      <div>
        {eyebrow && (
          <div className="text-xs font-bold tracking-widest text-primary/80 uppercase mb-1">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm md:text-base text-muted-foreground mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        {secondaryAction && (
          <Button variant="outline" onClick={onSecondaryAction}>
            {secondaryAction}
          </Button>
        )}
        {action && (
          <Button onClick={onAction} className="gap-2 shadow">
            <Plus className="h-4 w-4" />
            <span>{action}</span>
          </Button>
        )}
      </div>
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value?: number | string | null;
  delta?: string;
  icon: Icon;
  tone?: 'green' | 'amber' | 'blue' | 'purple' | 'rose';
}

export function StatCard({ label, value, delta, icon: IconComp, tone = 'green' }: StatCardProps) {
  const numberRef = React.useRef<HTMLSpanElement>(null);
  const numValue =
    typeof value === 'number'
      ? value
      : !isNaN(Number(value)) && value !== null && value !== '' && value !== undefined
        ? Number(value)
        : null;

  React.useEffect(() => {
    if (numValue === null || !numberRef.current) return;
    const target = { val: 0 };
    const tween = gsap.to(target, {
      val: numValue,
      duration: 0.85,
      ease: 'power2.out',
      roundProps: 'val',
      onUpdate: () => {
        if (numberRef.current) {
          numberRef.current.textContent = target.val.toLocaleString();
        }
      }
    });
    return () => {
      tween.kill();
    };
  }, [numValue]);

  const toneMap = {
    green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    blue: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    purple: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  };

  return (
    <Card className="gsap-card-hover hover:shadow-md transition-shadow">
      <CardContent className="p-5 flex flex-col justify-between h-full">
        <div className="flex items-center justify-between mb-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${toneMap[tone] || toneMap.green}`}>
            <IconComp className="h-5 w-5" />
          </div>
          {delta && <span className="text-xs font-semibold text-muted-foreground">{delta}</span>}
        </div>
        <div>
          <div className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            {numValue !== null ? (
              <span ref={numberRef}>{numValue.toLocaleString()}</span>
            ) : (
              value ?? '—'
            )}
          </div>
          <div className="text-xs font-medium text-muted-foreground mt-1">
            {label}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Status({ value }: { value?: string | null }) {
  const v = (value || 'unknown').toLowerCase();
  const raw = (value || 'UNKNOWN').toUpperCase();

  const isUrgent = raw === 'HIGH';
  const isPending = raw === 'PENDING' || raw === 'ASSIGNED';
  const isSuccess = ['VERIFIED', 'APPROVED', 'AVAILABLE', 'COMPLETED', 'GOOD', 'RESCUED'].includes(raw);
  const isDanger = ['REJECTED', 'CRITICAL', 'CANCELLED'].includes(raw);
  const isInfo = ['IN_PROGRESS', 'IN_CARE', 'IN_RESCUE', 'IN_SHELTER', 'MEDIUM'].includes(raw);
  const isSpecial = raw === 'ADOPTED';

  let variant: 'secondary' | 'destructive' | 'success' | 'warning' | 'info' | 'purple' = 'secondary';
  if (isUrgent || isDanger) variant = 'destructive';
  else if (isSuccess) variant = 'success';
  else if (isPending) variant = 'warning';
  else if (isInfo) variant = 'info';
  else if (isSpecial) variant = 'purple';

  return (
    <Badge variant={variant} className="gap-1.5 py-1 px-2.5 font-medium capitalize">
      <span
        className={`w-1.5 h-1.5 rounded-full bg-current ${isUrgent ? 'animate-ping' : ''}`}
      />
      <span>{v.replaceAll('_', ' ')}</span>
    </Badge>
  );
}

export interface FilterChipOption {
  label: string;
  value: string;
  count?: number | null;
}

export interface FilterChipsProps {
  options: Array<string | FilterChipOption>;
  value: string;
  onChange: (val: string) => void;
}

export function FilterChips({ options, value, onChange }: FilterChipsProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {options.map((opt) => {
        const key = typeof opt === 'string' ? opt : opt.value;
        const label = typeof opt === 'string' ? opt : opt.label;
        const count = typeof opt === 'object' && opt.count !== undefined ? opt.count : null;
        const active = value === key;

        return (
          <Button
            key={key}
            type="button"
            variant={active ? 'default' : 'outline'}
            size="sm"
            className="rounded-full gap-2 shrink-0 h-8"
            onClick={() => onChange(key)}
          >
            <span>{label}</span>
            {count !== null && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-primary-foreground/20' : 'bg-muted'}`}>
                {count}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}

export interface EmptyProps {
  title?: string;
  text?: string;
  action?: string | null;
  onAction?: () => void;
}

export function Empty({
  title = 'Nothing here yet',
  text = 'New records will appear here as soon as they are added.',
  action,
  onAction
}: EmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-12">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-primary mb-3">
        <Heart className="h-6 w-6" />
      </div>
      <h4 className="text-base font-semibold text-foreground">{title}</h4>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm">{text}</p>
      {action && onAction && (
        <Button size="sm" onClick={onAction} className="mt-4 gap-1.5">
          <Plus className="h-4 w-4" />
          <span>{action}</span>
        </Button>
      )}
    </div>
  );
}

export interface ModalProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({ title, subtitle, children, onClose, size = 'md' }: ModalProps) {
  const sizeClasses = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-2xl',
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={sizeClasses[size] || sizeClasses.md}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {subtitle && <DialogDescription>{subtitle}</DialogDescription>}
        </DialogHeader>
        <div className="py-2">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'primary' | 'danger';
  loading?: boolean;
}

export function ConfirmModal({
  isOpen,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'primary',
  loading = false
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !loading && onCancel()}>
      <DialogContent className="sm:max-w-md text-center sm:text-left">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${variant === 'danger' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
              {variant === 'danger' ? <Warning className="h-5 w-5" /> : <WarningCircle className="h-5 w-5" />}
            </div>
            <div>
              <DialogTitle>{title}</DialogTitle>
              {message && <DialogDescription className="mt-1">{message}</DialogDescription>}
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'destructive' : 'default'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
}

export function Field({ label, hint, children, required }: FieldProps) {
  return (
    <div className="grid gap-1.5 text-left mb-3">
      <div className="flex justify-between items-center">
        <label className="text-xs font-semibold text-foreground">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export interface SearchBoxProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export function SearchBox({ value, onChange, placeholder = 'Search...' }: SearchBoxProps) {
  return (
    <div className="relative flex-1 max-w-md">
      <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9 pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export interface TableComponentProps {
  headers: string[];
  children: ReactNode;
}

export function Table({ headers, children }: TableComponentProps) {
  return (
    <div className="rounded-lg border bg-card">
      <ShadcnTable>
        <TableHeader>
          <TableRow>
            {headers.map((h, i) => (
              <TableHead key={i}>{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </ShadcnTable>
    </div>
  );
}

export interface ToastProps {
  notice?: Notice | string | null;
  onClose?: () => void;
}

export function Toast({ notice, onClose }: ToastProps) {
  if (!notice) return null;

  const isError =
    (typeof notice === 'object' && notice.type === 'error') ||
    (typeof notice === 'string' && notice.toLowerCase().includes('fail'));
  const message = typeof notice === 'string' ? notice : notice.message;

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg text-sm transition-all duration-300 animate-in slide-in-from-bottom-5 ${
        isError
          ? 'bg-destructive text-destructive-foreground border-destructive/20'
          : 'bg-emerald-900 text-white border-emerald-800'
      }`}
    >
      <div className="shrink-0">
        {isError ? <WarningCircle className="h-4 w-4" /> : <Check className="h-4 w-4" />}
      </div>
      <span className="font-medium">{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-auto opacity-70 hover:opacity-100 p-0.5 rounded"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export interface SkeletonProps {
  count?: number;
  height?: number;
}

export function Skeleton({ count = 3, height = 40 }: SkeletonProps) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-full bg-muted/60 animate-pulse rounded-md"
          style={{ height }}
        />
      ))}
    </div>
  );
}
