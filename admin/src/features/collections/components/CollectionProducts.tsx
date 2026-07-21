import { useState } from 'react';
import { Card, Button, Input, List, Image, Empty } from 'antd';
import { PlusOutlined, CloseOutlined } from '@ant-design/icons';

const { Search } = Input;

interface CollectionProductsProps {
  products: any[];
  availableProducts: any[];
  onAddProduct: (productId: number) => void;
  onRemoveProduct: (productId: number) => void;
  isRemoving?: boolean;
  removingProductId?: string;
}

export function CollectionProducts({
  products,
  availableProducts,
  onAddProduct,
  onRemoveProduct,
  isRemoving,
  removingProductId,
}: CollectionProductsProps) {
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAvailableProducts = availableProducts
    .filter((p: any) => !products.find((cp: any) => cp.id === p.id))
    .filter((p: any) =>
      (p.name || p.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <Card
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Sản phẩm ({products.length})</span>
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => setShowProductPicker(!showProductPicker)}
          >
            Thêm sản phẩm
          </Button>
        </div>
      }
    >
      {showProductPicker && (
        <div style={{ marginBottom: 16, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
          <Search
            placeholder="Tìm kiếm sản phẩm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            <List
              dataSource={filteredAvailableProducts}
              renderItem={(product: any) => (
                <List.Item
                  onClick={() => {
                    onAddProduct(product.id);
                    setSearchQuery('');
                  }}
                  style={{ cursor: 'pointer', padding: 8 }}
                >
                  <List.Item.Meta
                    avatar={
                      product.images?.[0] && (
                        <Image
                          src={product.images[0].url}
                          alt={product.name || product.title}
                          width={48}
                          height={48}
                          style={{ objectFit: 'cover', borderRadius: 4 }}
                          preview={false}
                        />
                      )
                    }
                    title={product.name || product.title}
                    description={`${Number(product.priceRange?.minVariantPrice?.amount || product.variants?.[0]?.price || product.price || 0).toLocaleString()}đ`}
                  />
                  <Button size="small">Thêm</Button>
                </List.Item>
              )}
            />
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <Empty description="Chưa có sản phẩm nào" />
      ) : (
        <List
          dataSource={products}
          renderItem={(product: any) => (
            <List.Item
              actions={[
                <Button
                  type="text"
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => onRemoveProduct(product.id)}
                  loading={isRemoving && removingProductId === product.id.toString()}
                />,
              ]}
            >
              <List.Item.Meta
                avatar={
                  product.images?.[0] && (
                    <Image
                      src={product.images[0].url}
                      alt={product.name || product.title}
                      width={48}
                      height={48}
                      style={{ objectFit: 'cover', borderRadius: 4 }}
                      preview={false}
                    />
                  )
                }
                title={product.name || product.title}
                description={`${Number(product.priceRange?.minVariantPrice?.amount || product.variants?.[0]?.price || product.price || 0).toLocaleString()}đ`}
              />
            </List.Item>
          )}
        />
      )}
    </Card>
  );
}
