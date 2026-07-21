import React, { useEffect, useState } from 'react';
import { Form, Input, InputNumber, Button, Table, Typography, Popconfirm } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { FormInstance } from 'antd';

const { Text } = Typography;

interface OptionData {
  name: string;
  values: string[];
}

interface VariantData {
  id?: string;
  title: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  inventoryQuantity: number;
  selectedOptionsMap?: Record<string, string>;
  isManual?: boolean;
}

interface Props {
  form: FormInstance;
  value?: VariantData[];
  onChange?: (variants: VariantData[]) => void;
}

export const AutoVariantsManager: React.FC<Props> = ({ form, value, onChange }) => {
  const options: OptionData[] = Form.useWatch('options', form) || [];
  const variants = value || [];
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [bulkPrice, setBulkPrice] = useState<number | null>(null);
  const [bulkInventory, setBulkInventory] = useState<number | null>(null);

  const applyBulk = () => {
    const newVariants = variants.map(v => ({
      ...v,
      price: bulkPrice !== null ? bulkPrice : v.price,
      inventoryQuantity: bulkInventory !== null ? bulkInventory : v.inventoryQuantity,
    }));
    form.setFieldValue('variants', newVariants);
  };

  useEffect(() => {
    if (isUpdating) return;
    
    // Only auto-generate if we have valid options
    const validOptions = options.filter(opt => opt.name && opt.values && opt.values.length > 0);
    
    if (validOptions.length === 0) {
      if (variants.length === 0) {
        setIsUpdating(true);
        form.setFieldValue('variants', [{ title: 'Default', sku: '', price: 0, inventoryQuantity: 0, isManual: true }]);
        setTimeout(() => setIsUpdating(false), 0);
      }
      return;
    }

    // Generate cartesian product
    const cartesianProduct = validOptions.reduce((acc, option) => {
      const temp: any[] = [];
      option.values.forEach(value => {
        if (acc.length === 0) {
          temp.push({ [option.name]: value });
        } else {
          acc.forEach(item => {
            temp.push({ ...item, [option.name]: value });
          });
        }
      });
      return temp;
    }, [] as any[]);

    const newVariants = cartesianProduct.map(combo => {
      const title = Object.values(combo).join(' / ');
      
      const existing = variants.find(v => {
        if (v.selectedOptionsMap && Object.keys(v.selectedOptionsMap).length > 0) {
          const keys = Object.keys(combo);
          if (keys.length !== Object.keys(v.selectedOptionsMap).length) return false;
          return keys.every(k => v.selectedOptionsMap![k] === combo[k]);
        }
        return v.title === title; 
      });

      if (existing) {
        return {
          ...existing,
          title,
          selectedOptionsMap: combo,
          isManual: false,
        };
      }

      const defaultPrice = variants.length > 0 ? variants[0].price : 0;
      const defaultCompareAtPrice = variants.length > 0 ? variants[0].compareAtPrice : undefined;

      return {
        title,
        sku: '',
        price: defaultPrice || 0,
        compareAtPrice: defaultCompareAtPrice,
        inventoryQuantity: 0,
        selectedOptionsMap: combo,
        isManual: false,
      };
    });

    if (JSON.stringify(newVariants) !== JSON.stringify(variants)) {
      setIsUpdating(true);
      if (onChange) {
        onChange(newVariants);
      } else {
        form.setFieldValue('variants', newVariants);
      }
      setTimeout(() => setIsUpdating(false), 0);
    }
  }, [options, variants, isUpdating, form, onChange]);

  const hasOptions = options.some(opt => opt.name && opt.values && opt.values.length > 0);

  const updateVariant = (index: number, field: keyof VariantData, val: any) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: val };
    if (onChange) {
      onChange(newVariants);
    } else {
      form.setFieldValue('variants', newVariants);
    }
  };

  let columns: any[] = [];

  if (hasOptions) {
    const validOptions = options.filter(opt => opt.name && opt.values && opt.values.length > 0);
    validOptions.forEach(opt => {
      columns.push({
        title: opt.name,
        dataIndex: ['selectedOptionsMap', opt.name],
        key: `opt-${opt.name}`,
        render: (text: string) => (
          <Text strong>{text}</Text>
        ),
      });
    });
  } else {
    columns.push({
      title: 'Biến thể',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, _: any, index: number) => (
        <Input 
          value={text} 
          onChange={(e) => updateVariant(index, 'title', e.target.value)} 
          placeholder="Tên biến thể..."
        />
      ),
    });
  }

  columns.push(
    {
      title: 'Giá *',
      dataIndex: 'price',
      key: 'price',
      width: 150,
      render: (value: number, _: any, index: number) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          value={value}
          onChange={(val) => updateVariant(index, 'price', val || 0)}
          formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number(v!.replace(/,/g, '')) as any}
        />
      ),
    },
    {
      title: 'Giá so sánh',
      dataIndex: 'compareAtPrice',
      key: 'compareAtPrice',
      width: 150,
      render: (value: number | undefined, _: any, index: number) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          value={value}
          onChange={(val) => updateVariant(index, 'compareAtPrice', val)}
          formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => Number(v!.replace(/,/g, '')) as any}
        />
      ),
    },
    {
      title: 'Kho',
      dataIndex: 'inventoryQuantity',
      key: 'inventoryQuantity',
      width: 100,
      render: (value: number, _: any, index: number) => (
        <InputNumber
          style={{ width: '100%' }}
          min={0}
          value={value}
          onChange={(val) => updateVariant(index, 'inventoryQuantity', val || 0)}
        />
      ),
    },
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 150,
      render: (value: string, _: any, index: number) => (
        <Input
          value={value}
          onChange={(e) => updateVariant(index, 'sku', e.target.value)}
          placeholder="SKU"
        />
      ),
    }
  );

  if (!hasOptions) {
    columns.push({
      title: '',
      key: 'action',
      dataIndex: 'action',
      width: 50,
      render: (_: any, __: any, index: number) => (
        variants.length > 1 ? (
          <Popconfirm title="Xóa biến thể này?" onConfirm={() => {
            const newVariants = [...variants];
            newVariants.splice(index, 1);
            if (onChange) {
              onChange(newVariants);
            } else {
              form.setFieldValue('variants', newVariants);
            }
          }}>
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        ) : <div />
      ),
    });
  }

  return (
    <div className="space-y-4">
      {variants.length > 0 && hasOptions && (
        <div style={{ marginBottom: 16, padding: 16, background: '#fafafa', borderRadius: 8, display: 'flex', gap: 16, alignItems: 'end' }}>
          <div>
            <div style={{ marginBottom: 4 }}>
              <Text strong>Giá bán *</Text>
            </div>
            <InputNumber 
              value={bulkPrice} 
              onChange={setBulkPrice} 
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => Number(v!.replace(/,/g, '')) as any}
              style={{ width: 150 }} 
              min={0}
              placeholder="0"
            />
          </div>
          <div>
            <div style={{ marginBottom: 4 }}>
              <Text strong>Tồn kho</Text>
            </div>
            <InputNumber 
              value={bulkInventory} 
              onChange={setBulkInventory} 
              style={{ width: 100 }} 
              min={0}
              placeholder="0"
            />
          </div>
          <Button type="primary" onClick={applyBulk}>Áp dụng cho tất cả</Button>
        </div>
      )}

      {variants.length > 0 && (
        <Table
          dataSource={variants}
          columns={columns}
          pagination={false}
          size="middle"
          rowKey={(record, index) => record.id || record.title + index}
          bordered
        />
      )}
      {!hasOptions && (
        <Button 
          type="dashed" 
          block 
          icon={<PlusOutlined />}
          style={{ marginTop: 16 }}
          onClick={() => {
            const newVariants = [...variants, { title: 'New Variant', sku: '', price: 0, inventoryQuantity: 0, isManual: true }];
            form.setFieldValue('variants', newVariants);
          }}
        >
          Thêm biến thể
        </Button>
      )}
    </div>
  );
};
