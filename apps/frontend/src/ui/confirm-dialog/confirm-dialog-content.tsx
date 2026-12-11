import { AlertDialog } from '@heroui/react';

import { Button } from '#ui/button/button.ts';

import { useStyles } from './use-confirm-dialog.styles.ts';

interface ConfirmDialogContentProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}

export function ConfirmDialogContent({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDialogContentProps) {
  const styles = useStyles();

  return (
    <AlertDialog.Dialog>
      <AlertDialog.Header>
        <AlertDialog.Heading>{title}</AlertDialog.Heading>
      </AlertDialog.Header>
      <AlertDialog.Body className={styles.body()}>{description}</AlertDialog.Body>
      <AlertDialog.Footer>
        <Button slot="close" variant="tertiary">
          {cancelLabel}
        </Button>
        <Button slot="close" variant="danger" onPress={onConfirm}>
          {confirmLabel}
        </Button>
      </AlertDialog.Footer>
    </AlertDialog.Dialog>
  );
}
