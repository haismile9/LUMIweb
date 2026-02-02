// prisma/seeders/coupons.js
// Seeder cho Coupons

export const coupons = [
    {
        code: 'WELCOME10',
        type: 'PERCENTAGE',
        value: 10, // Giảm 10%
        minOrderAmount: 200000, // Đơn tối thiểu 200k
        maxDiscountAmount: 100000, // Giảm tối đa 100k
        usageLimit: null, // Không giới hạn
        usageLimitPerUser: 1, // Mỗi user dùng 1 lần
        description: 'Giảm 10% cho khách hàng mới (tối đa 100k)',
        isActive: true,
    },
    {
        code: 'SALE20',
        type: 'PERCENTAGE',
        value: 20, // Giảm 20%
        minOrderAmount: 500000, // Đơn tối thiểu 500k
        maxDiscountAmount: 200000, // Giảm tối đa 200k
        usageLimit: 100, // Chỉ 100 lần sử dụng
        usageLimitPerUser: 2,
        description: 'Giảm 20% (tối đa 200k, áp dụng đơn từ 500k)',
        isActive: true,
    },
    {
        code: 'FREESHIP',
        type: 'FREE_SHIPPING',
        value: 0, // Không cần value cho FREE_SHIPPING
        minOrderAmount: 300000, // Đơn tối thiểu 300k
        maxDiscountAmount: null,
        usageLimit: null,
        usageLimitPerUser: null,
        description: 'Miễn phí vận chuyển cho đơn từ 300k',
        isActive: true,
    },
    {
        code: 'LUMI50K',
        type: 'FIXED_AMOUNT',
        value: 50000, // Giảm 50k
        minOrderAmount: 400000, // Đơn tối thiểu 400k
        maxDiscountAmount: null,
        usageLimit: 50,
        usageLimitPerUser: 1,
        description: 'Giảm 50.000đ cho đơn từ 400k',
        isActive: true,
    },
];

export default coupons;
