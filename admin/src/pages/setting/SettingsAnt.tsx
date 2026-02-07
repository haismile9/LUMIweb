import { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Input,
  Card,
  Space,
  Typography,
  Tag,
  Modal,
  message,
  Alert,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  SaveOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { settingsAPI } from '@/lib/api';

const { Title, Text } = Typography;

interface Setting {
  id: string;
  key: string;
  value: string;
  type: string;
  description?: string;
}

export default function SettingsAnt() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await settingsAPI.getAll();
      setSettings(data.data || []);
    } catch (error: any) {
      message.error('Không thể tải cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (key: string, value: string) => {
    try {
      await settingsAPI.update(key, { value });
      message.success('Đã cập nhật');
      setEditMode(null);
      fetchSettings();
    } catch (error: any) {
      message.error(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleDelete = (key: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Xóa cài đặt này?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: async () => {
        try {
          await settingsAPI.delete(key);
          message.success('Đã xóa');
          fetchSettings();
        } catch (error: any) {
          message.error(error.message || 'Có lỗi xảy ra');
        }
      },
    });
  };

  const startEdit = (setting: Setting) => {
    setEditMode(setting.key);
    setEditValue(setting.value);
  };

  const cancelEdit = () => {
    setEditMode(null);
    setEditValue('');
  };

  const columns: ColumnsType<Setting> = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 200,
      render: (key) => (
        <Tag style={{ fontFamily: 'monospace', fontSize: 13 }}>{key}</Tag>
      ),
    },
    {
      title: 'Giá trị',
      dataIndex: 'value',
      key: 'value',
      render: (value, record) => {
        if (editMode === record.key) {
          return (
            <Space.Compact style={{ width: '100%' }}>
              <Input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onPressEnter={() => handleUpdate(record.key, editValue)}
                autoFocus
              />
              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={() => handleUpdate(record.key, editValue)}
              >
                Lưu
              </Button>
              <Button onClick={cancelEdit}>Hủy</Button>
            </Space.Compact>
          );
        }
        return <Text strong>{value}</Text>;
      },
    },
    {
      title: 'Kiểu',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type) => (
        <Tag color="blue" style={{ fontSize: 11 }}>
          {type}
        </Tag>
      ),
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      render: (description) => (
        <Text type="secondary" style={{ fontSize: 13 }}>
          {description || '-'}
        </Text>
      ),
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => {
        if (editMode === record.key) return null;
        return (
          <Space size="small">
            <Tooltip title="Chỉnh sửa">
              <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => startEdit(record)}
              />
            </Tooltip>
            <Tooltip title="Xóa">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(record.key)}
              />
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Cài đặt hệ thống
          </Title>
          <Text type="secondary">Quản lý các cài đặt toàn cục</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />}>
          Thêm cài đặt
        </Button>
      </div>

      {/* Table */}
      <Card title="Danh sách cài đặt">
        <Table
          columns={columns}
          dataSource={settings}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `Tổng ${total} cài đặt`,
          }}
        />
      </Card>

      {/* Warning */}
      <Alert
        message="Lưu ý"
        description="Các cài đặt hệ thống ảnh hưởng đến toàn bộ ứng dụng. Hãy cẩn thận khi chỉnh sửa."
        type="warning"
        showIcon
        style={{ marginTop: 24 }}
      />
    </div>
  );
}
