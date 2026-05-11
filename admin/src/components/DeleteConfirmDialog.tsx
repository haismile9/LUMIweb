import { Button, Modal } from 'antd';

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  productTitle: string;
  isLoading?: boolean;
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  productTitle,
  isLoading = false,
}: DeleteConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onCancel={() => onOpenChange(false)}
      title={<span className="text-lg font-semibold">Xóa vĩnh viễn sản phẩm?</span>}
      width={480}
      destroyOnHidden
      footer={[
        <Button key="cancel" onClick={() => onOpenChange(false)} disabled={isLoading}>
          Hủy
        </Button>,
        <Button key="delete" type="primary" danger loading={isLoading} onClick={onConfirm}>
          {isLoading ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
        </Button>,
      ]}
    >
      <div className="space-y-3 pt-2">
        <div className="text-sm text-gray-600">Bạn đang chuẩn bị xóa vĩnh viễn:</div>
        <div className="text-base font-medium text-gray-900 pl-4 border-l-2 border-gray-300">
          {productTitle}
        </div>
        <div className="text-sm text-red-600">Hành động này không thể hoàn tác.</div>
      </div>
    </Modal>
  );
}
