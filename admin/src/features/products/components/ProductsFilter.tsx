import { Tabs, Input } from 'antd';
import { Search } from 'lucide-react';

interface ProductsFilterProps {
  status: string;
  onStatusChange: (status: string) => void;
  search: string;
  onSearchChange: (search: string) => void;
  counts: { active: number; draft: number; archived: number };
}

export function ProductsFilter({
  status,
  onStatusChange,
  search,
  onSearchChange,
  counts,
}: ProductsFilterProps) {
  return (
    <div className="p-4 border-b">
      <div className="flex items-center justify-between gap-4">
        <Tabs
          activeKey={status}
          onChange={onStatusChange}
          items={[
            {
              key: 'ACTIVE',
              label: `Hoạt động${counts.active > 0 ? ` (${counts.active})` : ''}`,
            },
            {
              key: 'DRAFT',
              label: `Nháp${counts.draft > 0 ? ` (${counts.draft})` : ''}`,
            },
            {
              key: 'ARCHIVED',
              label: `Đã lưu trữ${counts.archived > 0 ? ` (${counts.archived})` : ''}`,
            },
          ]}
        />

        <Input
          placeholder="Tìm kiếm sản phẩm..."
          prefix={<Search className="h-4 w-4 text-gray-400" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ width: 300 }}
          allowClear
        />
      </div>
    </div>
  );
}
