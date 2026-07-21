import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Form, Button, Typography, Spin, Space, message, Modal } from 'antd';
import { ArrowLeftOutlined, SaveOutlined, DeleteOutlined } from '@ant-design/icons';
import { productsAPI } from '@/features/products/services/productsApi';
import {
  useCollectionDetailQuery,
  useUpdateCollectionMutation,
  useDeleteCollectionMutation,
  useAddProductToCollectionMutation,
  useRemoveProductFromCollectionMutation,
} from '../hooks/useCollections';
import { CollectionForm } from '../components/CollectionForm';
import { CollectionProducts } from '../components/CollectionProducts';
import { Collection } from '../services/collectionsApi';

const { Title } = Typography;

export default function CollectionEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  // Custom Hooks
  const { data: collectionData, isLoading: loading, error } = useCollectionDetailQuery(id);
  const updateMutation = useUpdateCollectionMutation();
  const deleteMutation = useDeleteCollectionMutation(() => {
    navigate('/collections');
  });
  const addProductMutation = useAddProductToCollectionMutation();
  const removeProductMutation = useRemoveProductFromCollectionMutation();

  // Fetch available products for search picker
  const { data: productsData } = useQuery({
    queryKey: ['available-products'],
    queryFn: () => productsAPI.getAll({ limit: 100 }),
  });

  const collection = (collectionData as any)?.collection || collectionData;
  const products = collection?.products?.map((p: any) => p.product || p) || [];
  const availableProducts = productsData?.products || productsData?.data || [];

  useEffect(() => {
    if (collection) {
      form.setFieldsValue({
        title: collection.title,
        handle: collection.handle,
        description: collection.description || '',
        isVisible: collection.isVisible,
        isFeatured: collection.isFeatured,
      });
    }
  }, [collection, form]);

  useEffect(() => {
    if (error) {
      console.error('Error fetching collection:', error);
      message.error('Không thể tải bộ sưu tập');
      navigate('/collections');
    }
  }, [error, navigate]);

  const handleUpdate = async (values: Partial<Collection>) => {
    updateMutation.mutate({
      id: id!,
      data: {
        title: values.title,
        handle: values.handle,
        description: values.description || '',
        isVisible: values.isVisible ?? true,
        isFeatured: values.isFeatured ?? false,
      },
    });
  };

  const handleAddProduct = async (productId: number) => {
    addProductMutation.mutate({
      id: id!,
      productIds: [String(productId)],
    });
  };

  const handleRemoveProduct = async (productId: number) => {
    removeProductMutation.mutate({
      id: id!,
      productIds: [String(productId)],
    });
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Xóa bộ sưu tập này? Sản phẩm sẽ không bị xóa.',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: () => {
        deleteMutation.mutate(id!);
      },
    });
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  const ActionsNode = (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Button
        type="primary"
        htmlType="submit"
        loading={updateMutation.isPending}
        icon={<SaveOutlined />}
        block
        size="large"
      >
        Cập nhật
      </Button>
      <Button onClick={() => navigate('/collections')} block disabled={updateMutation.isPending}>
        Hủy
      </Button>
      <Button
        danger
        icon={<DeleteOutlined />}
        onClick={handleDelete}
        loading={deleteMutation.isPending}
        block
      >
        Xóa bộ sưu tập
      </Button>
    </Space>
  );

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/collections')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Chỉnh sửa bộ sưu tập
        </Title>
      </div>

      <CollectionForm 
        form={form} 
        onFinish={handleUpdate}
        productsNode={
          <CollectionProducts
            products={products}
            availableProducts={availableProducts}
            onAddProduct={handleAddProduct}
            onRemoveProduct={handleRemoveProduct}
            isRemoving={removeProductMutation.isPending}
            removingProductId={removeProductMutation.variables?.productIds[0]}
          />
        }
        actionsNode={ActionsNode}
      />
    </div>
  );
}
