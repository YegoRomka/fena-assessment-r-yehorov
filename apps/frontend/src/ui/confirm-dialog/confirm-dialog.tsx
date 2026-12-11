import { AlertDialog } from '@heroui/react';

import { Button, type ButtonProps } from '#ui/button/button.ts';

import { ConfirmDialogContent } from './confirm-dialog-content.tsx';

interface ConfirmDialogProps {
  triggerLabel: string;
  triggerVariant?: ButtonProps['variant'];
  triggerSize?: ButtonProps['size'];
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  isPending?: boolean;
  isDisabled?: boolean;
  onConfirm: () => void;
  className?: string;
}

export function ConfirmDialog({
  triggerLabel,
  triggerVariant = 'secondary',
  triggerSize,
  isPending,
  isDisabled,
  className,
  ...content
}: ConfirmDialogProps) {
  return (
    <AlertDialog>
      <Button
        variant={triggerVariant}
        size={triggerSize}
        isPending={isPending}
        isDisabled={isDisabled}
        className={className}
      >
        {triggerLabel}
      </Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container size="sm">
          <ConfirmDialogContent {...content} />
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
