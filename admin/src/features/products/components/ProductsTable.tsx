import { Table, Dropdown, Tag, Image } from 'antd';
import type { TableColumnsType, TableProps, MenuProps } from 'antd';
import { MoreVertical, Package } from 'lucide-react';
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  RedoOutlined,
  FileImageOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { VariantsManager } from './VariantsManager';

interface Product {
  id: string;
  title: string;
  handle: string;
  status: string;
  featuredImage?: { url: string };
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
  };
  variants: any[];
  createdAt: string;
}

interface ProductsTableProps {
  products: Product[];
  total: number;
  loading: boolean;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onHardDelete: (id: string, title: string) => void;
  onUpdate: () => void;
}

export function ProductsTable({
  products,
  total,
  loading,
  page,
  limit,
  onPageChange,
  onArchive,
  onRestore,
  onHardDelete,
  onUpdate,
}: ProductsTableProps) {
  const navigate = useNavigate();

  const formatPrice = (amount: string, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency,
    }).format(Number(amount));
  };

  const getActionMenuItems = (record: Product): MenuProps['items'] => {
    const items: MenuProps['items'] = [
      {
        key: 'view',
        icon: <EyeOutlined />,
        label: 'Xem trên web',
        onClick: () => window.open(`http://localhost:3000/product/${record.handle}`, '_blank'),
      },
      {
        key: 'edit',
        icon: <EditOutlined />,
        label: 'Chỉnh sửa',
        onClick: () => navigate(`/products/${record.id}/edit`),
      },
    ];

    if (record.status === 'ARCHIVED') {
      items.push(
        { type: 'divider' },
        {
          key: 'restore',
          icon: <RedoOutlined />,
          label: 'Khôi phục',
          onClick: () => onRestore(record.id),
        },
        {
          key: 'delete',
          icon: <DeleteOutlined />,
          label: 'Xóa vĩnh viễn',
          danger: true,
          onClick: () => onHardDelete(record.id, record.title),
        }
      );
    } else {
      items.push(
        { type: 'divider' },
        {
          key: 'archive',
          icon: <DeleteOutlined />,
          label: 'Lưu trữ',
          danger: true,
          onClick: () => onArchive(record.id),
        }
      );
    }

    return items;
  };

  const columns: TableColumnsType<Product> = [
    {
      title: 'Sản phẩm',
      dataIndex: 'title',
      key: 'title',
      fixed: 'left',
      width: 300,
      render: (text, record) => (
        <div className="flex items-center gap-3">
          {record.featuredImage?.url ? (
            <Image
              src={record.featuredImage.url}
              alt={record.title}
              width={48}
              height={48}
              className="rounded object-cover"
              preview={{
                mask: <div className="flex items-center gap-2"><EyeOutlined /> Xem</div>,
              }}
            />
          ) : (
            <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
              <FileImageOutlined className="text-gray-400" />
            </div>
          )}
          <div>
            <div className="font-medium">{text}</div>
            <div className="text-sm text-gray-500">{record.handle}</div>
          </div>
        </div>
      ),
      sorter: (a, b) => a.title.localeCompare(b.title),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => {
        const statusConfig = {
          ACTIVE: { color: 'green', text: 'Hoạt động' },
          DRAFT: { color: 'default', text: 'Nháp' },
          ARCHIVED: { color: 'red', text: 'Đã lưu trữ' },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || { color: 'default', text: status };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
      filters: [
        { text: 'Hoạt động', value: 'ACTIVE' },
        { text: 'Nháp', value: 'DRAFT' },
        { text: 'Đã lưu trữ', value: 'ARCHIVED' },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: 'Giá',
      dataIndex: 'priceRange',
      key: 'price',
      width: 150,
      render: (priceRange) =>
        priceRange?.minVariantPrice
          ? formatPrice(priceRange.minVariantPrice.amount, priceRange.minVariantPrice.currencyCode)
          : 'Liên hệ',
      sorter: (a, b) => {
        const priceA = Number(a.priceRange?.minVariantPrice?.amount || 0);
        const priceB = Number(b.priceRange?.minVariantPrice?.amount || 0);
        return priceA - priceB;
      },
    },
    {
      title: 'Tồn kho',
      dataIndex: 'variants',
      key: 'inventory',
      width: 100,
      render: (variants: any[]) => {
        const total = variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        return (
          <span className={total === 0 ? 'text-red-600' : ''}>
            {total}
          </span>
        );
      },
      sorter: (a, b) => {
        const totalA = a.variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        const totalB = b.variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        return totalA - totalB;
      },
    },
    {
      title: 'Biến thể',
      dataIndex: 'variants',
      key: 'variantsCount',
      width: 100,
      render: (variants: any[]) => (
        <Tag color="blue">{variants?.length || 0} biến thể</Tag>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date) => new Date(date).toLocaleDateString('vi-VN'),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: 'Thao tác',
      key: 'action',
      fixed: 'right',
      width: 80,
      render: (_, record) => (
        <Dropdown menu={{ items: getActionMenuItems(record) }} trigger={['click']}>
          <button className="text-gray-600 hover:text-gray-700">
            <MoreVertical className="h-4 w-4" />
          </button>
        </Dropdown>
      ),
    },
  ];

  const handleTableChange: TableProps<Product>['onChange'] = (pagination) => {
    if (pagination && pagination.current) {
      onPageChange(pagination.current);
    }
  };

  return (
    <Table
      columns={columns}
      dataSource={products}
      rowKey="id"
      loading={loading}
      onChange={handleTableChange}
      expandable={{
        expandedRowRender: (record) => (
          <VariantsManager
            product={record}
            onUpdate={onUpdate}
          />
        ),
        rowExpandable: (record) => record.variants !== undefined,
      }}
      pagination={{
        current: page,
        pageSize: limit,
        total: total,
        showSizeChanger: false,
        showTotal: (total) => `Tổng ${total} sản phẩm`,
        placement: ['bottomCenter'],
      }}
      scroll={{ x: 1200 }}
      locale={{
        emptyText: (
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-lg font-medium">Không có sản phẩm nào</p>
            <p className="text-sm text-gray-600 mt-2">
              Bắt đầu bằng cách thêm sản phẩm đầu tiên
            </p>
          </div>
        ),
      }}
    />
  );
}
