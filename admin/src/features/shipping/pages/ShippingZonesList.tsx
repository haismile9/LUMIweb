import { useState } from 'react';
import {
  Card,
  Button,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Spin,
  Empty,
  Popconfirm,
  Tooltip,
  Badge,
  Statistic,
  Divider,
  Switch,
  Drawer,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  GiftOutlined,
  CloseOutlined,
  TruckOutlined,
  CheckCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  useShippingZonesQuery,
  useDeleteZoneMutation,
  useRemoveLocationMutation,
  useDeleteRateMutation,
  useUpdateZoneMutation,
} from '../hooks/useShippingZones';
import ZoneFormModal from '../components/ZoneFormModal';
import ProvincePickerModal from '../components/ProvincePickerModal';
import RateFormModal from '../components/RateFormModal';
import type { ShippingZone, ShippingZoneRate } from '../types';

const { Title, Text } = Typography;

const formatVND = (amount: string | number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    Number(amount),
  );

export default function ShippingZonesList() {
  const { data: zones = [], isLoading } = useShippingZonesQuery();
  const deleteMutation = useDeleteZoneMutation();
  const updateMutation = useUpdateZoneMutation();

  // Drawer state — zone được chọn để xem detail
  const [drawerZoneId, setDrawerZoneId] = useState<string | null>(null);

  // Modal states
  const [zoneModal, setZoneModal] = useState<{ open: boolean; zone?: ShippingZone | null }>({
    open: false,
    zone: null,
  });
  const [provinceModal, setProvinceModal] = useState(false);
  const [rateModal, setRateModal] = useState<{ open: boolean; rate?: ShippingZoneRate | null }>({
    open: false,
    rate: null,
  });

  const drawerZone = zones.find((z) => z.id === drawerZoneId) ?? null;
  const removeLocationMutation = useRemoveLocationMutation(drawerZoneId ?? '');
  const deleteRateMutation = useDeleteRateMutation(drawerZoneId ?? '');

  const activeCount = zones.filter((z) => z.isActive).length;
  const totalProvinces = zones.reduce((sum, z) => sum + z.locations.length, 0);

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <>
      {/* ── Header ─────────────────────────────────────── */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={4} style={{ margin: 0, marginBottom: 4 }}>
            Khu vực vận chuyển
          </Title>
          <Text type="secondary">
            Phân chia tỉnh/thành theo zone và cấu hình phí giao hàng từng khu vực
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setZoneModal({ open: true, zone: null })}
        >
          Thêm khu vực
        </Button>
      </div>

      {/* ── Stats Row ──────────────────────────────────── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng khu vực"
              value={zones.length}
              prefix={<TruckOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đang hoạt động"
              value={activeCount}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tỉnh/thành đã phân vùng"
              value={totalProvinces}
              suffix="/ 34"
              prefix={<EnvironmentOutlined style={{ color: '#722ed1' }} />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* ── Zone Cards List ─────────────────────────────── */}
      <Card title={`Danh sách khu vực vận chuyển (${zones.length})`}>
        {zones.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Space direction="vertical" size={4}>
                <Text>Chưa có khu vực vận chuyển nào</Text>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Tạo ít nhất 1 zone "Toàn quốc" làm fallback cho tất cả đơn hàng
                </Text>
              </Space>
            }
            style={{ padding: '48px 0' }}
          >
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setZoneModal({ open: true, zone: null })}
            >
              Tạo khu vực đầu tiên
            </Button>
          </Empty>
        ) : (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {zones.map((zone) => {
              const isFallback = zone.locations.length === 0;
              const activeRates = zone.rates.filter((r) => r.isActive).length;

              return (
                <Card
                  key={zone.id}
                  type="inner"
                  style={{
                    backgroundColor: zone.isActive ? '#fff' : '#fafafa',
                    opacity: zone.isActive ? 1 : 0.75,
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s',
                  }}
                  hoverable
                  onClick={() => setDrawerZoneId(zone.id)}
                >
                  <Row gutter={16} align="middle">
                    <Col flex="auto">
                      <Space direction="vertical" size="small" style={{ width: '100%' }}>
                        {/* Title row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 48, height: 48,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: 8,
                            backgroundColor: zone.isActive ? '#f0f5ff' : '#f0f0f0',
                          }}>
                            <EnvironmentOutlined style={{ fontSize: 22, color: zone.isActive ? '#2f54eb' : '#999' }} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                              <Title level={5} style={{ margin: 0 }}>{zone.name}</Title>
                              <Tag color={zone.isActive ? 'success' : 'default'}>
                                {zone.isActive ? 'Hoạt động' : 'Đã tắt'}
                              </Tag>
                              {isFallback && (
                                <Tooltip title="Zone không gán tỉnh cụ thể — áp dụng cho tất cả tỉnh chưa được phân vùng">
                                  <Tag color="purple">Toàn quốc</Tag>
                                </Tooltip>
                              )}
                            </div>
                            {zone.description && (
                              <Text type="secondary" style={{ fontSize: 13 }}>
                                {zone.description}
                              </Text>
                            )}
                          </div>
                        </div>

                        {/* Info row */}
                        <Row gutter={24} style={{ marginTop: 4 }}>
                          <Col>
                            <Space size={4}>
                              <EnvironmentOutlined style={{ color: '#2f54eb' }} />
                              <Text type="secondary">
                                <Text strong>{zone.locations.length}</Text> tỉnh/thành
                              </Text>
                            </Space>
                          </Col>
                          <Col>
                            <Space size={4}>
                              <DollarOutlined style={{ color: '#52c41a' }} />
                              <Text type="secondary">
                                <Text strong>{activeRates}</Text> mức phí hoạt động
                              </Text>
                            </Space>
                          </Col>
                          <Col>
                            <Text type="secondary">Thứ tự: {zone.position}</Text>
                          </Col>
                        </Row>

                        {/* Province tags preview */}
                        {zone.locations.length > 0 && (
                          <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {zone.locations.slice(0, 6).map((loc) => (
                              <Tag key={loc.id} color="blue" style={{ margin: 0 }}>
                                {loc.province.name}
                              </Tag>
                            ))}
                            {zone.locations.length > 6 && (
                              <Tag color="default" style={{ margin: 0 }}>
                                +{zone.locations.length - 6} tỉnh khác
                              </Tag>
                            )}
                          </div>
                        )}
                      </Space>
                    </Col>

                    {/* Actions */}
                    <Col onClick={(e) => e.stopPropagation()}>
                      <Space direction="vertical" size={8} align="center">
                        <Switch
                          size="small"
                          checked={zone.isActive}
                          loading={updateMutation.isPending && updateMutation.variables?.id === zone.id}
                          onChange={() => updateMutation.mutate({ id: zone.id, dto: { isActive: !zone.isActive } })}
                        />
                        <Space size={4}>
                          <Tooltip title="Chỉnh sửa">
                            <Button
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() => setZoneModal({ open: true, zone })}
                            />
                          </Tooltip>
                          <Popconfirm
                            title="Xác nhận xóa zone"
                            description={
                              <Space direction="vertical" size={4}>
                                <span>Xóa zone &ldquo;{zone.name}&rdquo;?</span>
                                {zone.locations.length > 0 && (
                                  <Text type="warning" style={{ fontSize: 12 }}>
                                    <WarningOutlined /> {zone.locations.length} tỉnh sẽ không còn được phân vùng
                                  </Text>
                                )}
                              </Space>
                            }
                            onConfirm={() => deleteMutation.mutate(zone.id)}
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                          >
                            <Button
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              loading={deleteMutation.isPending && deleteMutation.variables === zone.id}
                            />
                          </Popconfirm>
                        </Space>
                      </Space>
                    </Col>
                  </Row>
                </Card>
              );
            })}
          </Space>
        )}
      </Card>

      {/* ── Detail Drawer ───────────────────────────────── */}
      <Drawer
        open={!!drawerZone}
        onClose={() => setDrawerZoneId(null)}
        title={
          drawerZone ? (
            <Space>
              <EnvironmentOutlined style={{ color: '#2f54eb' }} />
              {drawerZone.name}
              <Tag color={drawerZone.isActive ? 'success' : 'default'}>
                {drawerZone.isActive ? 'Hoạt động' : 'Tắt'}
              </Tag>
            </Space>
          ) : null
        }
        width={520}
        destroyOnHidden
      >
        {drawerZone && (
          <Space direction="vertical" size={24} style={{ width: '100%' }}>
            {/* Locations section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Space>
                  <Text strong>Tỉnh/thành phố</Text>
                  <Badge count={drawerZone.locations.length} showZero color="#2f54eb" />
                </Space>
                <Button
                  size="small"
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={() => setProvinceModal(true)}
                >
                  Thêm tỉnh
                </Button>
              </div>

              {drawerZone.locations.length === 0 ? (
                <div style={{ padding: '16px 0', textAlign: 'center' }}>
                  <Text type="secondary" style={{ fontSize: 13 }}>Chưa gán tỉnh nào</Text>
                  <div style={{ marginTop: 4 }}>
                    <Text style={{ fontSize: 12, color: '#9254de' }}>
                      ✦ Zone không có tỉnh hoạt động như fallback "Toàn quốc"
                    </Text>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {drawerZone.locations.map((loc) => (
                    <Tag
                      key={loc.id}
                      closable
                      closeIcon={
                        <Popconfirm
                          title={`Gỡ "${loc.province.name}" khỏi zone?`}
                          onConfirm={() => removeLocationMutation.mutate(loc.provinceCode)}
                          okText="Gỡ"
                          cancelText="Hủy"
                          okButtonProps={{ danger: true }}
                        >
                          <CloseOutlined />
                        </Popconfirm>
                      }
                      onClose={(e) => e.preventDefault()}
                      color="blue"
                      style={{ fontSize: 13, padding: '4px 10px', margin: 0 }}
                    >
                      {loc.province.name}
                    </Tag>
                  ))}
                </div>
              )}
            </div>

            <Divider style={{ margin: 0 }} />

            {/* Rates section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Space>
                  <Text strong>Mức phí vận chuyển</Text>
                  <Badge count={drawerZone.rates.filter((r) => r.isActive).length} showZero color="#52c41a" />
                </Space>
                <Button
                  size="small"
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={() => setRateModal({ open: true, rate: null })}
                >
                  Thêm mức phí
                </Button>
              </div>

              {drawerZone.rates.length === 0 ? (
                <div style={{ padding: '16px 0', textAlign: 'center' }}>
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    Chưa có mức phí nào — thêm ít nhất 1 để zone hoạt động
                  </Text>
                </div>
              ) : (
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  {drawerZone.rates.map((rate, idx) => (
                    <div key={rate.id}>
                      {idx > 0 && <Divider style={{ margin: '8px 0' }} />}
                      <Row align="middle" gutter={8}>
                        <Col flex="auto">
                          <Space direction="vertical" size={2}>
                            <Space size={8}>
                              <Text strong style={{ color: rate.isActive ? undefined : '#999' }}>
                                {rate.name}
                              </Text>
                              {!rate.isActive && <Tag color="default">Tắt</Tag>}
                            </Space>
                            <Space size={16} wrap>
                              <Text style={{ color: '#52c41a', fontWeight: 500 }}>
                                <DollarOutlined /> {formatVND(rate.price)}
                              </Text>
                              {rate.freeShippingThreshold && Number(rate.freeShippingThreshold) > 0 && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  <GiftOutlined /> Free ship ≥ {formatVND(rate.freeShippingThreshold)}
                                </Text>
                              )}
                              {rate.estimatedDays && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  <ClockCircleOutlined />{' '}
                                  {rate.estimatedDaysMax
                                    ? `${rate.estimatedDays}–${rate.estimatedDaysMax} ngày`
                                    : `${rate.estimatedDays} ngày`}
                                </Text>
                              )}
                            </Space>
                          </Space>
                        </Col>
                        <Col>
                          <Space size={4}>
                            <Button
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() => setRateModal({ open: true, rate })}
                            />
                            <Popconfirm
                              title={`Xóa mức phí "${rate.name}"?`}
                              onConfirm={() => deleteRateMutation.mutate(rate.id)}
                              okText="Xóa"
                              cancelText="Hủy"
                              okButtonProps={{ danger: true }}
                            >
                              <Button
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                                loading={deleteRateMutation.isPending && deleteRateMutation.variables === rate.id}
                              />
                            </Popconfirm>
                          </Space>
                        </Col>
                      </Row>
                    </div>
                  ))}
                </Space>
              )}
            </div>
          </Space>
        )}
      </Drawer>

      {/* ── Modals ─────────────────────────────────────── */}
      <ZoneFormModal
        open={zoneModal.open}
        zone={zoneModal.zone}
        onClose={() => setZoneModal({ open: false, zone: null })}
      />

      {drawerZone && (
        <>
          <ProvincePickerModal
            open={provinceModal}
            zone={drawerZone}
            allZones={zones}
            onClose={() => setProvinceModal(false)}
          />
          <RateFormModal
            open={rateModal.open}
            zoneId={drawerZone.id}
            zoneName={drawerZone.name}
            rate={rateModal.rate}
            onClose={() => setRateModal({ open: false, rate: null })}
          />
        </>
      )}
    </>
  );
}
