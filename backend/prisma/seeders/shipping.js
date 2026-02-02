// prisma/seeders/shipping.js
// Seeder cho Shipping Methods

export const shippingMethods = [
    {
        name: 'Giao hàng tiêu chuẩn',
        code: 'standard',
        price: 30000, // 30k VND
        freeShippingThreshold: 500000, // Miễn phí ship đơn >= 500k
        estimatedDays: 3,
        estimatedDaysMax: 5,
        description: 'Giao hàng trong 3-5 ngày làm việc',
        isActive: true,
        position: 1,
    },
    {
        name: 'Giao hàng nhanh',
        code: 'express',
        price: 50000, // 50k VND
        freeShippingThreshold: 1000000, // Miễn phí ship đơn >= 1 triệu
        estimatedDays: 1,
        estimatedDaysMax: 2,
        description: 'Giao hàng trong 1-2 ngày làm việc',
        isActive: true,
        position: 2,
    },
    {
        name: 'Giao hàng hỏa tốc (Nội thành)',
        code: 'same_day',
        price: 80000, // 80k VND
        freeShippingThreshold: null, // Không miễn phí
        estimatedDays: 0,
        estimatedDaysMax: 1,
        description: 'Giao trong ngày (chỉ áp dụng nội thành HCM, Hà Nội)',
        availableProvinces: ['HCM', 'HN'], // Chỉ HCM và Hà Nội
        isActive: true,
        position: 3,
    },
];

export default shippingMethods;
