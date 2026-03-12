import prisma from "../config/db.js";
import bcrypt from "bcryptjs";

export const getAllUsers = async (req, res) => {
    try {
        // Lấy query params cho pagination
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const search = req.query.search || '';
        const role = req.query.role || '';

        // Build where clause for filters
        const where = {};
        
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
            ];
        }
        
        if (role && role !== 'all') {
            where.role = role;
        }

        // Lấy users và total count song song
        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    phone: true,
                    avatar: true,
                    role: true,
                    status: true,
                    emailVerified: true,
                    createdAt: true,
                    updatedAt: true,
                }
            }),
            prisma.user.count(where)
        ]);

        res.status(200).json({
            data: users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const createUser = async (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ 
                message: 'Email và password là bắt buộc' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                message: 'Password phải có ít nhất 6 ký tự' 
            });
        }

        // Kiểm tra email đã tồn tại
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({ 
                message: 'Email đã được sử dụng' 
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Tạo user mới
        const newUser = await prisma.user.create({
            data: {
                email,
                name: name || null,
                password: hashedPassword,
                phone: phone || null,
                role: role || 'CUSTOMER',
                status: 'ACTIVE'
            },
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                role: true,
                status: true,
                createdAt: true,
            }
        });

        res.status(201).json(newUser);
    } catch (error) {
        console.error('Lỗi khi tạo người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                avatar: true,
                role: true,
                status: true,
                emailVerified: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: {
                        orders: true,
                        reviews: true,
                        addresses: true,
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ 
                message: 'Không tìm thấy người dùng' 
            });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Lỗi khi lấy thông tin người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};
    
export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, avatar, password, role, status } = req.body;

        // Kiểm tra user tồn tại
        const existingUser = await prisma.user.findUnique({
            where: { id }
        });

        if (!existingUser) {
            return res.status(404).json({ 
                message: 'Không tìm thấy người dùng' 
            });
        }

        // Nếu update email, kiểm tra email mới có bị trùng không
        if (email && email !== existingUser.email) {
            const emailExists = await prisma.user.findUnique({
                where: { email }
            });

            if (emailExists) {
                return res.status(409).json({ 
                    message: 'Email đã được sử dụng' 
                });
            }
        }

        // Prepare update data
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (email !== undefined) updateData.email = email;
        if (phone !== undefined) updateData.phone = phone;
        if (avatar !== undefined) updateData.avatar = avatar;
        if (role !== undefined) updateData.role = role;
        if (status !== undefined) updateData.status = status;

        // Hash password nếu có update
        if (password) {
            if (password.length < 6) {
                return res.status(400).json({ 
                    message: 'Password phải có ít nhất 6 ký tự' 
                });
            }
            updateData.password = await bcrypt.hash(password, 10);
        }

        // Update user
        const updatedUser = await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                email: true,
                name: true,
                phone: true,
                avatar: true,
                role: true,
                status: true,
                updatedAt: true,
            }
        });

        res.status(200).json(updatedUser);
    } catch (error) {
        console.error('Lỗi khi cập nhật người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Kiểm tra user tồn tại
        const existingUser = await prisma.user.findUnique({
            where: { id }
        });

        if (!existingUser) {
            return res.status(404).json({ 
                message: 'Không tìm thấy người dùng' 
            });
        }

        // Soft delete - đổi status thành INACTIVE
        await prisma.user.update({
            where: { id },
            data: { status: 'INACTIVE' }
        });

        res.status(200).json({ 
            message: 'Xóa người dùng thành công (soft delete)' 
        });
    } catch (error) {
        console.error('Lỗi khi xóa người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Hard delete (xóa vĩnh viễn)
export const hardDeleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Kiểm tra user tồn tại
        const existingUser = await prisma.user.findUnique({
            where: { id }
        });

        if (!existingUser) {
            return res.status(404).json({ 
                message: 'Không tìm thấy người dùng' 
            });
        }

        // Hard delete
        await prisma.user.delete({
            where: { id }
        });

        res.status(200).json({ 
            message: 'Xóa người dùng vĩnh viễn thành công' 
        });
    } catch (error) {
        console.error('Lỗi khi xóa người dùng:', error);
        res.status(500).json({ 
            message: 'Lỗi máy chủ nội bộ',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};