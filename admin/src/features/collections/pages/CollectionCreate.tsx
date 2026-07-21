import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Typography, Space } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { useCreateCollectionMutation } from '../hooks/useCollections';
import { CollectionForm } from '../components/CollectionForm';

const { Title } = Typography;

export default function CollectionCreate() {
  const navigate = useNavigate();
  const [form] = Form.useForm();

  // Create mutation
  const createMutation = useCreateCollectionMutation(() => {
    navigate('/collections');
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    const handle = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    form.setFieldsValue({ handle });
  };

  const handleSubmit = async (values: any) => {
    createMutation.mutate({
      title: values.title,
      handle: values.handle,
      description: values.description || '',
      isVisible: values.isVisible ?? true,
      isFeatured: values.isFeatured ?? false,
    });
  };

  useEffect(() => {
    form.setFieldsValue({
      isVisible: true,
      isFeatured: false,
    });
  }, [form]);

  const ActionsNode = (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Button
        type="primary"
        htmlType="submit"
        loading={createMutation.isPending}
        icon={<SaveOutlined />}
        block
        size="large"
      >
        Tạo bộ sưu tập
      </Button>

      <Button onClick={() => navigate('/collections')} block disabled={createMutation.isPending}>
        Hủy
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
          Tạo bộ sưu tập mới
        </Title>
      </div>

      <CollectionForm
        form={form}
        onFinish={handleSubmit}
        onTitleChange={handleNameChange}
        actionsNode={ActionsNode}
      />
    </div>
  );
}
