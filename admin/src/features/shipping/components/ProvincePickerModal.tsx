import { useState, useMemo } from 'react';
import {
  Modal,
  Input,
  List,
  Tag,
  Checkbox,
  Spin,
  Empty,
  Typography,
  Alert,
} from 'antd';
import { SearchOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useProvincesQuery } from '../hooks/useLocations';
import { useBulkAssignLocationsMutation } from '../hooks/useShippingZones';
import type { ShippingZone, Province } from '../types';

const { Text } = Typography;

interface ProvincePickerModalProps {
  open: boolean;
  zone: ShippingZone;
  /** Tất cả zones (để detect tỉnh đã thuộc zone khác) */
  allZones: ShippingZone[];
  onClose: () => void;
}

export default function ProvincePickerModal({
  open,
  zone,
  allZones,
  onClose,
}: ProvincePickerModalProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const { data: provinces = [], isLoading } = useProvincesQuery();
  const bulkMutation = useBulkAssignLocationsMutation(zone.id, () => {
    setSelected([]);
    onClose();
  });

  // Tập hợp provinceCode đã có trong zone hiện tại
  const currentZoneCodes = useMemo(
    () => new Set(zone.locations.map((l) => l.provinceCode)),
    [zone.locations],
  );

  // Map provinceCode → tên zone khác đang giữ tỉnh đó
  const takenByOtherZone = useMemo(() => {
    const map: Record<string, string> = {};
    allZones.forEach((z) => {
      if (z.id === zone.id) return;
      z.locations.forEach((l) => {
        map[l.provinceCode] = z.name;
      });
    });
    return map;
  }, [allZones, zone.id]);

  const filtered = useMemo(() => {
    if (!search.trim()) return provinces;
    const q = search.toLowerCase();
    return provinces.filter(
      (p: Province) =>
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.code.includes(q),
    );
  }, [provinces, search]);

  const handleToggle = (code: string, disabled: boolean) => {
    if (disabled) return;
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  // Danh sách tỉnh có thể chọn trong kết quả filter hiện tại
  const selectableFiltered = useMemo(
    () =>
      filtered.filter(
        (p: Province) => !currentZoneCodes.has(p.code) && !takenByOtherZone[p.code],
      ),
    [filtered, currentZoneCodes, takenByOtherZone],
  );

  const selectedInFiltered = selectableFiltered.filter((p) => selected.includes(p.code));
  const isAllSelected = selectableFiltered.length > 0 && selectedInFiltered.length === selectableFiltered.length;
  const isIndeterminate = selectedInFiltered.length > 0 && !isAllSelected;

  const handleSelectAll = () => {
    if (isAllSelected) {
      // Bỏ chọn tất cả tỉnh trong kết quả filter hiện tại
      const filterCodes = new Set(selectableFiltered.map((p) => p.code));
      setSelected((prev) => prev.filter((c) => !filterCodes.has(c)));
    } else {
      // Chọn tất cả tỉnh khả dụng trong kết quả filter hiện tại
      const newCodes = selectableFiltered.map((p) => p.code);
      setSelected((prev) => Array.from(new Set([...prev, ...newCodes])));
    }
  };

  const handleOk = () => {
    if (selected.length === 0) return;
    bulkMutation.mutate(selected);
  };

  const handleClose = () => {
    setSearch('');
    setSelected([]);
    onClose();
  };


  return (
    <Modal
      open={open}
      title={
        <span>
          <EnvironmentOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          Thêm tỉnh/thành vào &ldquo;{zone.name}&rdquo;
        </span>
      }
      onCancel={handleClose}
      onOk={handleOk}
      okText={`Thêm ${selected.length > 0 ? `(${selected.length})` : ''} vào zone`}
      okButtonProps={{ disabled: selected.length === 0, loading: bulkMutation.isPending }}
      cancelText="Hủy"
      width={560}
      destroyOnHidden
    >
      <div style={{ marginBottom: 12 }}>
        <Input
          prefix={<SearchOutlined />}
          placeholder="Tìm tỉnh/thành phố..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
        />
      </div>

      <Alert
        type="info"
        showIcon
        message="Mỗi tỉnh/thành chỉ có thể thuộc 1 khu vực vận chuyển tại một thời điểm."
        style={{ marginBottom: 12 }}
      />

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : filtered.length === 0 ? (
        <Empty description="Không tìm thấy tỉnh/thành" />
      ) : (
        <div style={{ border: '1px solid #f0f0f0', borderRadius: 6, overflow: 'hidden' }}>
          {/* Select All header */}
          <div
            style={{
              padding: '10px 16px',
              borderBottom: '1px solid #f0f0f0',
              background: '#fafafa',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Checkbox
              checked={isAllSelected}
              indeterminate={isIndeterminate}
              onChange={handleSelectAll}
              disabled={selectableFiltered.length === 0}
            />
            <Text
              style={{ cursor: selectableFiltered.length === 0 ? 'not-allowed' : 'pointer', userSelect: 'none' }}
              onClick={() => selectableFiltered.length > 0 && handleSelectAll()}
            >
              {isAllSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </Text>
            {selectableFiltered.length > 0 && (
              <Text type="secondary" style={{ fontSize: 12, marginLeft: 'auto' }}>
                {selectedInFiltered.length}/{selectableFiltered.length} khả dụng
              </Text>
            )}
          </div>

          {/* Province list */}
          <div style={{ maxHeight: 340, overflowY: 'auto' }}>
          <List
            size="small"
            dataSource={filtered}
            renderItem={(province: Province) => {
              const isInCurrentZone = currentZoneCodes.has(province.code);
              const takenBy = takenByOtherZone[province.code];
              const isDisabled = isInCurrentZone || !!takenBy;
              const isChecked = selected.includes(province.code) || isInCurrentZone;

              return (
                <List.Item
                  key={province.code}
                  style={{
                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                    padding: '10px 16px',
                    background: isChecked && !isInCurrentZone ? '#e6f4ff' : undefined,
                    opacity: isDisabled && !isInCurrentZone ? 0.55 : 1,
                  }}
                  onClick={() => handleToggle(province.code, isDisabled)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
                    <Checkbox
                      checked={isChecked}
                      disabled={isDisabled}
                      onChange={() => handleToggle(province.code, isDisabled)}
                    />
                    <div style={{ flex: 1 }}>
                      <Text strong={!isDisabled}>{province.fullName}</Text>
                      <Text type="secondary" style={{ fontSize: 12, marginLeft: 6 }}>
                        #{province.code}
                      </Text>
                    </div>
                    {isInCurrentZone && (
                      <Tag color="blue" style={{ margin: 0 }}>Đã trong zone này</Tag>
                    )}
                    {takenBy && !isInCurrentZone && (
                      <Tag color="orange" style={{ margin: 0, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {takenBy}
                      </Tag>
                    )}
                  </div>
                </List.Item>
              );
            }}
          />
          </div>
        </div>
      )}

      <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
        {selectableFiltered.length} tỉnh/thành có thể thêm • {selected.length} đã chọn
      </Text>
    </Modal>
  );
}
