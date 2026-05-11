import { Button, Modal } from 'antd';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
  isLoading?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'default',
  isLoading = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onCancel={() => onOpenChange(false)}
      footer={[
        <Button key="cancel" onClick={() => onOpenChange(false)} disabled={isLoading}>
          {cancelText}
        </Button>,
        <Button
          key="confirm"
          type="primary"
          danger={variant === 'danger'}
          loading={isLoading}
          onClick={onConfirm}
        >
          {isLoading ? 'Đang xử lý...' : confirmText}
        </Button>,
      ]}
      title={title}
      width={480}
      destroyOnHidden
    >
      <div className="text-sm">{description}</div>
    </Modal>
  );
}
