import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import { Card, CardContent, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Plus, Search, Edit, Eye, Package, RotateCcw, Archive, Trash } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DeleteConfirmDialog } from '../../components/DeleteConfirmDialog';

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

export default function ProductsList() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE'); // ACTIVE, DRAFT, ARCHIVED
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ active: 0, draft: 0, archived: 0 });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; productId: string; productTitle: string }>({ 
    open: false, 
    productId: '', 
    productTitle: '' 
  });
  const [archiveDialog, setArchiveDialog] = useState<{ open: boolean; productId: string }>({ 
    open: false, 
    productId: '' 
  });
  const [restoreDialog, setRestoreDialog] = useState<{ open: boolean; productId: string }>({ 
    open: false, 
    productId: '' 
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const limit = 20;

  useEffect(() => {
    fetchProducts();
  }, [page, search, statusFilter]);

  const fetchProducts = async () => {
    if (!accessToken) return;

    setLoading(true);

    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(statusFilter !== 'ALL' && { status: statusFilter }),
      });

      const url = `http://127.0.0.1:5002/api/products?${queryParams}`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = await response.json();
      setProducts(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
      
      // Update counts if available
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = (id: string) => {
    setArchiveDialog({ open: true, productId: id });
  };

  const confirmArchive = async () => {
    setIsArchiving(true);
    try {
      const response = await fetch(`http://127.0.0.1:5002/api/products/${archiveDialog.productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.ok) {
        toast.success('Lưu trữ sản phẩm thành công');
        setArchiveDialog({ open: false, productId: '' });
        fetchProducts();
      } else {
        toast.error('Không thể lưu trữ sản phẩm');
      }
    } catch (error) {
      console.error('Error archiving product:', error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRestore = (id: string) => {
    setRestoreDialog({ open: true, productId: id });
  };

  const confirmRestore = async () => {
    setIsRestoring(true);
    try {
      const response = await fetch(`http://127.0.0.1:5002/api/products/${restoreDialog.productId}/restore`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.ok) {
        toast.success('Khôi phục sản phẩm thành công');
        setRestoreDialog({ open: false, productId: '' });
        fetchProducts();
      } else {
        toast.error('Không thể khôi phục sản phẩm');
      }
    } catch (error) {
      console.error('Error restoring product:', error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleHardDelete = (id: string, title: string) => {
    setDeleteDialog({ open: true, productId: id, productTitle: title });
  };

  const confirmHardDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`http://127.0.0.1:5002/api/products/${deleteDialog.productId}?permanent=true`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.ok) {
        toast.success('Xóa vĩnh viễn sản phẩm thành công');
        setDeleteDialog({ open: false, productId: '', productTitle: '' });
        fetchProducts();
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Không thể xóa sản phẩm' }));
        toast.error(errorData.message || 'Không thể xóa sản phẩm');
      }
    } catch (error: any) {
      console.error('Error hard deleting product:', error);
      toast.error(error.message || 'Có lỗi xảy ra');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatPrice = (amount: string, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency,
    }).format(Number(amount));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý sản phẩm</h1>
          <p className="text-gray-600">Quản lý toàn bộ sản phẩm trong hệ thống</p>
        </div>
        <Button asChild>
          <Link to="/products/new">
            <Plus className="mr-2 h-4 w-4" />
            Thêm sản phẩm
          </Link>
        </Button>
      </div>

      <Tabs value={statusFilter} onValueChange={(value) => {
        setStatusFilter(value);
        setPage(1);
      }}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <TabsList>
                <TabsTrigger value="ACTIVE">
                  Hoạt động {counts.active > 0 && <span className="ml-2 text-xs opacity-60">({counts.active})</span>}
                </TabsTrigger>
                <TabsTrigger value="DRAFT">
                  Nháp {counts.draft > 0 && <span className="ml-2 text-xs opacity-60">({counts.draft})</span>}
                </TabsTrigger>
                <TabsTrigger value="ARCHIVED">
                  Đã lưu trữ {counts.archived > 0 && <span className="ml-2 text-xs opacity-60">({counts.archived})</span>}
                </TabsTrigger>
              </TabsList>
              
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Tìm kiếm sản phẩm..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium">Không có sản phẩm nào</p>
              <p className="text-sm text-gray-600 mt-2">
                Bắt đầu bằng cách thêm sản phẩm đầu tiên
              </p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Giá</TableHead>
                    <TableHead>Tồn kho</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {product.featuredImage?.url && (
                            <div className="relative w-12 h-12 rounded overflow-hidden bg-gray-100">
                              <img
                                src={product.featuredImage.url}
                                alt={product.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{product.title}</p>
                            <p className="text-sm text-gray-600">
                              {product.handle}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            product.status === 'ACTIVE' 
                              ? 'default' 
                              : product.status === 'DRAFT'
                              ? 'secondary'
                              : 'outline'
                          }
                        >
                          {product.status === 'ACTIVE' 
                            ? 'Hoạt động' 
                            : product.status === 'DRAFT'
                            ? 'Nháp'
                            : 'Đã lưu trữ'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatPrice(
                          product.priceRange.minVariantPrice.amount,
                          product.priceRange.minVariantPrice.currencyCode
                        )}
                      </TableCell>
                      <TableCell>
                        {product.variants?.reduce(
                          (sum, v) => sum + (v.inventoryQuantity || 0),
                          0
                        ) || 0}
                      </TableCell>
                      <TableCell>
                        {new Date(product.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                          >
                            <a
                              href={`http://localhost:3000/product/${product.handle}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Eye className="h-4 w-4" />
                            </a>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                          >
                            <Link to={`/products/${product.id}/edit`}>
                              <Edit className="h-4 w-4" />
                            </Link>
                          </Button>
                          {product.status === 'ARCHIVED' ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRestore(product.id)}
                                title="Khôi phục sản phẩm"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleHardDelete(product.id, product.title)}
                                title="Xóa vĩnh viễn"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleArchive(product.id)}
                              title="Lưu trữ sản phẩm"
                            >
                              <Archive className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Trước
                  </Button>
                  <span className="text-sm text-gray-600">
                    Trang {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Sau
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      </Tabs>

      <DeleteConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmHardDelete}
        productTitle={deleteDialog.productTitle}
        isLoading={isDeleting}
      />

      <ConfirmDialog
        open={archiveDialog.open}
        onOpenChange={(open) => setArchiveDialog({ ...archiveDialog, open })}
        onConfirm={confirmArchive}
        title="Lưu trữ sản phẩm?"
        description="Sản phẩm sẽ không còn hiển thị trên trang web. Bạn có thể khôi phục lại sau."
        confirmText="Lưu trữ"
        isLoading={isArchiving}
      />

      <ConfirmDialog
        open={restoreDialog.open}
        onOpenChange={(open) => setRestoreDialog({ ...restoreDialog, open })}
        onConfirm={confirmRestore}
        title="Khôi phục sản phẩm?"
        description="Sản phẩm sẽ được chuyển về trạng thái Hoạt động và hiển thị trở lại trên trang web."
        confirmText="Khôi phục"
        isLoading={isRestoring}
      />
    </div>
  );
}
