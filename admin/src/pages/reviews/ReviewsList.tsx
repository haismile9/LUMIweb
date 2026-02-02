import { useState, useEffect } from 'react';
import { Star, CheckCircle, XCircle, MessageSquare, Image as ImageIcon, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { reviewsAPI, IMAGE_BASE_URL } from '@/lib/api';
import { toast } from 'sonner';

export default function ReviewsList() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [response, setResponse] = useState('');
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [selectedPhoto, setSelectedPhoto] = useState<{ filename: string; url: string } | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [statusFilter]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const data = await reviewsAPI.getAll({ page: 1, limit: 50, status: statusFilter || undefined });
      setReviews(data.data || []);
      
      // Update counts if available
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (error: any) {
      toast.error('Không thể tải đánh giá');
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (id: string, status: string) => {
    try {
      await reviewsAPI.moderate(id, status, response || undefined);
      toast.success(`Đã ${status === 'APPROVED' ? 'phê duyệt' : 'từ chối'}`);
      setSelectedReview(null);
      setResponse('');
      fetchReviews();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleApprovePhoto = async (filename: string) => {
    try {
      await reviewsAPI.approvePhoto(filename);
      toast.success('Đã duyệt ảnh và chuyển sang public bucket');
      fetchReviews();
    } catch (error: any) {
      toast.error('Lỗi khi duyệt ảnh: ' + error.message);
    }
  };

  const handleDeletePhoto = async (filename: string, bucket: 'pending' | 'public' = 'pending') => {
    if (!confirm(`Xóa ảnh này khỏi ${bucket} bucket?`)) return;
    
    try {
      await reviewsAPI.deletePhoto(filename, bucket);
      toast.success('Đã xóa ảnh');
      fetchReviews();
    } catch (error: any) {
      toast.error('Lỗi khi xóa ảnh: ' + error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      PENDING: { variant: 'secondary', text: 'Chờ duyệt' },
      APPROVED: { variant: 'default', text: 'Đã duyệt' },
      REJECTED: { variant: 'destructive', text: 'Từ chối' },
    };
    const { variant, text } = variants[status] || variants.PENDING;
    return <Badge variant={variant}>{text}</Badge>;
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý đánh giá</h1>
          <p className="text-gray-600">Kiểm duyệt và phản hồi đánh giá khách hàng</p>
        </div>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="PENDING">
            Chờ duyệt {counts.pending > 0 && <span className="ml-2 text-xs opacity-60">({counts.pending})</span>}
          </TabsTrigger>
          <TabsTrigger value="APPROVED">
            Đã duyệt {counts.approved > 0 && <span className="ml-2 text-xs opacity-60">({counts.approved})</span>}
          </TabsTrigger>
          <TabsTrigger value="REJECTED">
            Từ chối {counts.rejected > 0 && <span className="ml-2 text-xs opacity-60">({counts.rejected})</span>}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="text-center py-12">Đang tải...</div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Đánh giá</TableHead>
                <TableHead>Nội dung</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.map((review) => (
                <TableRow key={review.id}>
                  <TableCell>
                    <div className="font-medium">{review.product?.title}</div>
                    {review.isVerifiedPurchase && (
                      <Badge variant="outline" className="text-xs mt-1">Đã mua hàng</Badge>
                    )}
                  </TableCell>
                  <TableCell>{review.user?.name || review.user?.email}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs">
                      {review.title && <div className="font-medium">{review.title}</div>}
                      <div className="text-sm text-gray-600 line-clamp-2">{review.content}</div>
                      {review.images && review.images.length > 0 && (
                        <div className="flex gap-1 mt-2">
                          {review.images.slice(0, 3).map((img: string, idx: number) => (
                            <button
                              key={idx}
                              onClick={() => setSelectedPhoto({ filename: img, url: `${IMAGE_BASE_URL}${img}` })}
                              className="relative w-12 h-12 rounded border hover:border-blue-500"
                            >
                              <img
                                src={`${IMAGE_BASE_URL}${img}`}
                                alt={`Review ${idx + 1}`}
                                className="w-full h-full object-cover rounded"
                                onError={(e) => {
                                  // If image fails, show placeholder
                                  (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="48"%3E%3Crect fill="%23ddd"/%3E%3C/svg%3E';
                                }}
                              />
                            </button>
                          ))}
                          {review.images.length > 3 && (
                            <div className="w-12 h-12 rounded border flex items-center justify-center text-xs text-gray-500">
                              +{review.images.length - 3}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(review.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {review.status === 'PENDING' && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => handleModerate(review.id, 'APPROVED')}>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleModerate(review.id, 'REJECTED')}>
                            <XCircle className="h-4 w-4 text-red-600" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => setSelectedReview(review)}>
                            <MessageSquare className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {selectedReview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full">
            <h3 className="text-lg font-bold mb-4">Phản hồi đánh giá</h3>
            <Textarea value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Nhập phản hồi..." rows={4} className="mb-4" />
            <div className="flex gap-2">
              <Button onClick={() => handleModerate(selectedReview.id, 'APPROVED')} className="flex-1">Phê duyệt & Gửi</Button>
              <Button variant="outline" onClick={() => setSelectedReview(null)} className="flex-1">Hủy</Button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Preview Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50" onClick={() => setSelectedPhoto(null)}>
          <div className="max-w-4xl w-full bg-white rounded-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Preview ảnh đánh giá</h3>
              <Button variant="ghost" size="sm" onClick={() => setSelectedPhoto(null)}>✕</Button>
            </div>
            
            <img
              src={selectedPhoto.url}
              alt="Review photo"
              className="w-full max-h-[60vh] object-contain rounded mb-4"
            />

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleApprovePhoto(selectedPhoto.filename)}
              >
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                Duyệt ảnh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  handleDeletePhoto(selectedPhoto.filename, 'pending');
                  setSelectedPhoto(null);
                }}
              >
                <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                Xóa (Pending)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  handleDeletePhoto(selectedPhoto.filename, 'public');
                  setSelectedPhoto(null);
                }}
              >
                <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                Xóa (Public)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
