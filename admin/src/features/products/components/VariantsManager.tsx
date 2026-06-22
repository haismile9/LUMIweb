import React, { useState, useEffect } from 'react';
import { Table, Button, Input, InputNumber, Space, Typography, message, Card } from 'antd';
import { DeleteOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { productsAPI } from '@/features/products/services/productsApi';

const { Text } = Typography;

interface Variant {
  id?: string;
  tempId?: string;
  title: string;
  sku: string | null;
  price: string | number;
  inventoryQuantity: number;
}

interface Props {
  product: any;
  onUpdate: () => void;
}

export const VariantsManager: React.FC<Props> = ({ product, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [localVariants, setLocalVariants] = useState<Variant[]>([]);

  useEffect(() => {
    // Map variants to ensure types match
    const mappedVariants = (product.variants || []).map((v: any) => ({
      id: v.id,
      title: v.title,
      sku: v.sku || '',
      price: v.price,
      inventoryQuantity: v.inventoryQuantity || 0,
    }));
    setLocalVariants(mappedVariants);
  }, [product.variants]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await productsAPI.updateVariants(product.id, localVariants);
      message.success('Cập nhật biến thể thành công');
      onUpdate();
    } catch (error: any) {
      console.error('Error updating variants:', error);
      message.error(error.message || 'Có lỗi xảy ra khi cập nhật');
    } finally {
      setLoading(false);
    }
  };

  const addVariant = () => {
    setLocalVariants([
      ...localVariants,
      {
        tempId: crypto.randomUUID(),
        title: `Biến thể mới`,
        sku: '',
        price: 0,
        inventoryQuantity: 0,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    if (localVariants.length <= 1) {
      message.warning('Sản phẩm phải có ít nhất một biến thể');
      return;
    }
    const newVariants = localVariants.filter((_, i) => i !== index);
    setLocalVariants(newVariants);
  };

  const updateVariant = (index: number, field: keyof Variant, value: any) => {
    const newVariants = [...localVariants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    setLocalVariants(newVariants);
  };

  const columns = [
    {
      title: 'Tên biến thể',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, _record: Variant, index: number) => (
        <Input 
          value={text} 
          onChange={(e) => updateVariant(index, 'title', e.target.value)} 
          placeholder="Ví dụ: Đỏ / L"
        />
      ),
    },
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      render: (text: string, _record: Variant, index: number) => (
        <Input 
          value={text || ''} 
          onChange={(e) => updateVariant(index, 'sku', e.target.value)} 
          placeholder="SKU-123"
        />
      ),
    },
    {
      title: 'Giá (VND)',
      dataIndex: 'price',
      key: 'price',
      width: 180,
      render: (text: any, _record: Variant, index: number) => (
        <InputNumber
          value={parseFloat(text)}
          onChange={(value) => updateVariant(index, 'price', value || 0)}
          style={{ width: '100%' }}
          formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '') || 0)}
        />
      ),
    },
    {
      title: 'Tồn kho',
      dataIndex: 'inventoryQuantity',
      key: 'inventory',
      width: 120,
      render: (text: any, _record: Variant, index: number) => (
        <InputNumber
          value={text}
          onChange={(value) => updateVariant(index, 'inventoryQuantity', value || 0)}
          style={{ width: '100%' }}
          min={0}
        />
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 80,
      align: 'center' as const,
      render: (_: any, __: any, index: number) => (
        <Button 
          type="text" 
          danger 
          icon={<DeleteOutlined />} 
          onClick={() => removeVariant(index)}
        />
      ),
    },
  ];

  return (
    <Card 
      size="small" 
      title={<Text strong>Quản lý biến thể cho: {product.title}</Text>}
      className="m-2 bg-gray-50 border-blue-100"
      extra={
        <Space>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            loading={loading}
            onClick={handleSave}
            size="small"
          >
            Lưu thay đổi
          </Button>
        </Space>
      }
    >
      <Table
        dataSource={localVariants}
        columns={columns}
        pagination={false}
        size="small"
        rowKey={(record) => record.id || record.tempId || crypto.randomUUID()}
        footer={() => (
          <Button 
            type="dashed" 
            icon={<PlusOutlined />} 
            block 
            onClick={addVariant}
          >
            Thêm biến thể
          </Button>
        )}
      />
    </Card>
  );
};
