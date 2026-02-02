import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { productsAPI, categoriesAPI, collectionsAPI } from '@/lib/api';
import { ArrowLeft, Upload, X, Plus, Trash2 } from 'lucide-react';

interface ProductOption {
  name: string;
  values: string[];
}

interface ProductVariant {
  title: string;
  sku: string;
  price: string;
  compareAtPrice?: string;
  inventoryQuantity: number;
  selectedOptions?: { name: string; value: string }[];
}

export default function ProductCreate() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    title: '',
    handle: '',
    description: '',
    categoryId: '',
    availableForSale: true,
    isFeatured: false,
    tags: '',
    seoTitle: '',
    seoDescription: '',
  });

  const [options, setOptions] = useState<ProductOption[]>([]);
  
  const [variants, setVariants] = useState<ProductVariant[]>([
    {
      title: 'Default',
      sku: '',
      price: '0',
      compareAtPrice: '',
      inventoryQuantity: 0,
    },
  ]);

  useEffect(() => {
    fetchCategories();
    fetchCollections();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await categoriesAPI.getAll({ includeHidden: true, flat: true });
      setCategories(data.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchCollections = async () => {
    try {
      const data = await collectionsAPI.getAll();
      setCollections(data.data || []);
    } catch (error) {
      console.error('Error fetching collections:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Auto-generate handle from title
    if (name === 'title') {
      const handle = value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      setFormData((prev) => ({ ...prev, handle }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setImageFiles((prev) => [...prev, ...files]);

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        title: `Variant ${prev.length + 1}`,
        sku: '',
        price: '0',
        compareAtPrice: '',
        inventoryQuantity: 0,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    if (variants.length === 1) {
      alert('Phải có ít nhất 1 variant');
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: string, value: any) => {
    setVariants((prev) =>
      prev.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      )
    );
  };

  const addOption = () => {
    setOptions((prev) => [...prev, { name: '', values: [] }]);
  };

  const removeOption = (index: number) => {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const updateOption = (index: number, field: string, value: any) => {
    setOptions((prev) =>
      prev.map((opt, i) =>
        i === index ? { ...opt, [field]: value } : opt
      )
    );
  };

  const addOptionValue = (optionIndex: number, value: string) => {
    if (!value.trim()) return;
    setOptions((prev) =>
      prev.map((opt, i) =>
        i === optionIndex
          ? { ...opt, values: [...opt.values, value.trim()] }
          : opt
      )
    );
  };

  const removeOptionValue = (optionIndex: number, valueIndex: number) => {
    setOptions((prev) =>
      prev.map((opt, i) =>
        i === optionIndex
          ? { ...opt, values: opt.values.filter((_, vi) => vi !== valueIndex) }
          : opt
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();

      submitData.append('title', formData.title);
      submitData.append('handle', formData.handle);
      submitData.append('description', formData.description);
      submitData.append('categoryId', formData.categoryId);
      submitData.append('availableForSale', String(formData.availableForSale));
      submitData.append('isFeatured', String(formData.isFeatured));
      submitData.append('tags', formData.tags);
      submitData.append('seoTitle', formData.seoTitle);
      submitData.append('seoDescription', formData.seoDescription);

      // Prepare options with position
      const optionsData = options.map((opt, index) => ({
        name: opt.name,
        position: index,
        values: opt.values.map((val, vIndex) => ({
          name: val,
          position: vIndex,
        })),
      }));

      // Prepare variants with selectedOptions
      const variantsData = variants.map((variant) => {
        const selectedOptions = options.map((opt) => ({
          name: opt.name,
          value: variant.selectedOptions?.find((so) => so.name === opt.name)?.value || opt.values[0] || '',
        }));
        
        return {
          ...variant,
          selectedOptions: selectedOptions.filter((so) => so.value),
        };
      });

      submitData.append('options', JSON.stringify(optionsData));
      submitData.append('variants', JSON.stringify(variantsData));

      imageFiles.forEach((file) => {
        submitData.append('images', file);
      });

      await productsAPI.create(submitData);

      alert('Tạo sản phẩm thành công!');
      navigate('/products');
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate('/products')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Thêm sản phẩm mới</h1>
          <p className="text-gray-600 mt-1">Tạo sản phẩm mới cho cửa hàng</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Thông tin cơ bản</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Tên sản phẩm *</Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="handle">Handle (URL)</Label>
                  <Input
                    id="handle"
                    name="handle"
                    value={formData.handle}
                    onChange={handleInputChange}
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    /product/{formData.handle || 'slug'}
                  </p>
                </div>

                <div>
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={5}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Images */}
            <Card>
              <CardHeader>
                <CardTitle>Hình ảnh sản phẩm</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                      id="image-upload"
                    />
                    <label htmlFor="image-upload" className="cursor-pointer">
                      <Upload className="h-12 w-12 mx-auto text-gray-400" />
                      <p className="mt-2 text-sm text-gray-600">
                        Click để tải ảnh lên
                      </p>
                    </label>
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-4 gap-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Product Options */}
            <Card>
              <CardHeader>
                <CardTitle>Tùy chọn sản phẩm</CardTitle>
                <CardDescription>
                  Tạo các tùy chọn như Màu sắc, Kích thước trước khi thêm biến thể
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {options.map((option, optIndex) => (
                  <div key={optIndex} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Tùy chọn {optIndex + 1}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOption(optIndex)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>

                    <div>
                      <Label>Tên tùy chọn (vd: Màu sắc, Kích thước)</Label>
                      <Input
                        value={option.name}
                        onChange={(e) => updateOption(optIndex, 'name', e.target.value)}
                        placeholder="Màu sắc"
                      />
                    </div>

                    <div>
                      <Label>Giá trị</Label>
                      <div className="flex gap-2 mb-2">
                        <Input
                          placeholder="Nhập giá trị và nhấn Enter"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addOptionValue(optIndex, e.currentTarget.value);
                              e.currentTarget.value = '';
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => {
                            const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                            addOptionValue(optIndex, input.value);
                            input.value = '';
                          }}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {option.values.map((value, vIndex) => (
                          <div
                            key={vIndex}
                            className="bg-gray-100 px-3 py-1 rounded-full flex items-center gap-2 text-sm"
                          >
                            <span>{value}</span>
                            <button
                              type="button"
                              onClick={() => removeOptionValue(optIndex, vIndex)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                <Button type="button" variant="outline" onClick={addOption} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm tùy chọn
                </Button>
              </CardContent>
            </Card>

            {/* Variants */}
            <Card>
              <CardHeader>
                <CardTitle>Biến thể sản phẩm</CardTitle>
                <CardDescription>
                  Thêm các biến thể dựa trên các tùy chọn đã tạo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {variants.map((variant, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Variant {index + 1}</h4>
                      {variants.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeVariant(index)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Tên biến thể</Label>
                        <Input
                          value={variant.title}
                          onChange={(e) => updateVariant(index, 'title', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>SKU</Label>
                        <Input
                          value={variant.sku}
                          onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Option selections for this variant */}
                    {options.length > 0 && (
                      <div className="grid grid-cols-2 gap-4">
                        {options.map((option, optIdx) => (
                          <div key={optIdx}>
                            <Label>{option.name}</Label>
                            <Select
                              value={variant.selectedOptions?.find(so => so.name === option.name)?.value || ''}
                              onValueChange={(value) => {
                                const newSelectedOptions = variant.selectedOptions || [];
                                const existingIndex = newSelectedOptions.findIndex(so => so.name === option.name);
                                
                                if (existingIndex >= 0) {
                                  newSelectedOptions[existingIndex].value = value;
                                } else {
                                  newSelectedOptions.push({ name: option.name, value });
                                }
                                
                                updateVariant(index, 'selectedOptions', newSelectedOptions);
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={`Chọn ${option.name}`} />
                              </SelectTrigger>
                              <SelectContent>
                                {option.values.map((val) => (
                                  <SelectItem key={val} value={val}>
                                    {val}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Giá *</Label>
                        <Input
                          type="number"
                          value={variant.price}
                          onChange={(e) => updateVariant(index, 'price', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <Label>Giá so sánh</Label>
                        <Input
                          type="number"
                          value={variant.compareAtPrice || ''}
                          onChange={(e) => updateVariant(index, 'compareAtPrice', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Số lượng trong kho</Label>
                        <Input
                          type="number"
                          value={variant.inventoryQuantity}
                          onChange={(e) => updateVariant(index, 'inventoryQuantity', parseInt(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <Button type="button" variant="outline" onClick={addVariant} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm biến thể
                </Button>
              </CardContent>
            </Card>

            {/* SEO */}
            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="seoTitle">SEO Title</Label>
                  <Input
                    id="seoTitle"
                    name="seoTitle"
                    value={formData.seoTitle}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <Label htmlFor="seoDescription">SEO Description</Label>
                  <Textarea
                    id="seoDescription"
                    name="seoDescription"
                    value={formData.seoDescription}
                    onChange={handleInputChange}
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Trạng thái</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="availableForSale"
                    name="availableForSale"
                    checked={formData.availableForSale}
                    onChange={handleInputChange}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="availableForSale">Có thể bán</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isFeatured"
                    name="isFeatured"
                    checked={formData.isFeatured}
                    onChange={handleInputChange}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="isFeatured">Sản phẩm nổi bật</Label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Danh mục</CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={formData.categoryId}
                  onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  name="tags"
                  value={formData.tags}
                  onChange={handleInputChange}
                  placeholder="Ngăn cách bằng dấu phẩy"
                />
              </CardContent>
            </Card>

            <div className="sticky top-6 space-y-2">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Đang xử lý...' : 'Tạo sản phẩm'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => navigate('/products')}
                disabled={loading}
              >
                Hủy
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
