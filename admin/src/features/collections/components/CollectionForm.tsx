import { Form, Input, Card, Switch, Space, Typography, Row, Col } from 'antd';
import { FormInstance } from 'antd/es/form';

const { Text } = Typography;
const { TextArea } = Input;

import { Collection } from '../services/collectionsApi';

interface CollectionFormProps {
  form: FormInstance;
  onFinish: (values: Partial<Collection>) => void;
  productsNode?: React.ReactNode;
  actionsNode?: React.ReactNode;
  onTitleChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function CollectionForm({ form, onFinish, productsNode, actionsNode, onTitleChange }: CollectionFormProps) {
  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
    >
      <Row gutter={24}>
        {/* Main Content */}
        <Col xs={24} lg={16}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            {/* Basic Info */}
            <Card title="Thông tin cơ bản">
              <Form.Item
                label="Tên bộ sưu tập"
                name="title"
                rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
              >
                <Input placeholder="Bộ sưu tập Mùa Hè" onChange={onTitleChange} />
              </Form.Item>

              <Form.Item
                label="Handle"
                name="handle"
                rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                extra={`URL: /collections/${form.getFieldValue('handle') || 'slug'}`}
              >
                <Input placeholder="bo-suu-tap-mua-he" />
              </Form.Item>

              <Form.Item label="Mô tả" name="description">
                <TextArea rows={5} placeholder="Mô tả ngắn..." showCount maxLength={500} />
              </Form.Item>
            </Card>

            {/* Products Node */}
            {productsNode}
          </Space>
        </Col>

        {/* Sidebar */}
        <Col xs={24} lg={8}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            {/* Status */}
            <Card title="Trạng thái">
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                <Form.Item name="isVisible" valuePropName="checked" style={{ marginBottom: 0, marginRight: 12 }} noStyle>
                  <Switch />
                </Form.Item>
                <Text>Hiển thị</Text>
              </div>

              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name="isFeatured" valuePropName="checked" style={{ marginBottom: 0, marginRight: 12 }} noStyle>
                  <Switch />
                </Form.Item>
                <Text>Nổi bật</Text>
              </div>
            </Card>

            {/* Actions Node */}
            {actionsNode}
          </Space>
        </Col>
      </Row>
    </Form>
  );
}
