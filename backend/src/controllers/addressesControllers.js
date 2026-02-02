import prisma from '../config/db.js';

// GET USER ADDRESSES - GET /api/addresses
export const getAddresses = async (req, res) => {
    try {
        const userId = req.user.id;

        const addresses = await prisma.address.findMany({
            where: { userId },
            orderBy: [
                { isDefault: 'desc' }, // Default address first
                { createdAt: 'desc' },
            ],
        });

        res.status(200).json({
            data: addresses,
            total: addresses.length,
        });
    } catch (error) {
        console.error('Error fetching addresses:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET ADDRESS BY ID - GET /api/addresses/:id
export const getAddressById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const address = await prisma.address.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        res.status(200).json(address);
    } catch (error) {
        console.error('Error fetching address:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// CREATE ADDRESS - POST /api/addresses
export const createAddress = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            firstName,
            lastName,
            company,
            phone,
            address1,
            address2,
            city,
            province,
            country,
            zip,
            isDefault,
        } = req.body;

        // Validate required fields
        if (!firstName || !lastName || !address1 || !city || !zip) {
            return res.status(400).json({
                message: 'Missing required fields: firstName, lastName, address1, city, zip',
            });
        }

        // If setting as default, unset other defaults
        if (isDefault) {
            await prisma.address.updateMany({
                where: { userId },
                data: { isDefault: false },
            });
        }

        const address = await prisma.address.create({
            data: {
                userId,
                firstName,
                lastName,
                company,
                phone,
                address1,
                address2,
                city,
                province,
                country: country || 'VN',
                zip,
                isDefault: isDefault || false,
            },
        });

        res.status(201).json({
            message: 'Address created successfully',
            address,
        });
    } catch (error) {
        console.error('Error creating address:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// UPDATE ADDRESS - PUT /api/addresses/:id
export const updateAddress = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const {
            firstName,
            lastName,
            company,
            phone,
            address1,
            address2,
            city,
            province,
            country,
            zip,
            isDefault,
        } = req.body;

        // Check if address exists and belongs to user
        const existingAddress = await prisma.address.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!existingAddress) {
            return res.status(404).json({ message: 'Address not found' });
        }

        // If setting as default, unset other defaults
        if (isDefault && !existingAddress.isDefault) {
            await prisma.address.updateMany({
                where: {
                    userId,
                    id: { not: id },
                },
                data: { isDefault: false },
            });
        }

        const address = await prisma.address.update({
            where: { id },
            data: {
                firstName: firstName || existingAddress.firstName,
                lastName: lastName || existingAddress.lastName,
                company: company !== undefined ? company : existingAddress.company,
                phone: phone !== undefined ? phone : existingAddress.phone,
                address1: address1 || existingAddress.address1,
                address2: address2 !== undefined ? address2 : existingAddress.address2,
                city: city || existingAddress.city,
                province: province !== undefined ? province : existingAddress.province,
                country: country || existingAddress.country,
                zip: zip || existingAddress.zip,
                isDefault: isDefault !== undefined ? isDefault : existingAddress.isDefault,
            },
        });

        res.status(200).json({
            message: 'Address updated successfully',
            address,
        });
    } catch (error) {
        console.error('Error updating address:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// DELETE ADDRESS - DELETE /api/addresses/:id
export const deleteAddress = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const address = await prisma.address.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        await prisma.address.delete({
            where: { id },
        });

        // If deleted address was default, set another as default
        if (address.isDefault) {
            const firstAddress = await prisma.address.findFirst({
                where: { userId },
                orderBy: { createdAt: 'asc' },
            });

            if (firstAddress) {
                await prisma.address.update({
                    where: { id: firstAddress.id },
                    data: { isDefault: true },
                });
            }
        }

        res.status(200).json({ message: 'Address deleted successfully' });
    } catch (error) {
        console.error('Error deleting address:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// SET DEFAULT ADDRESS - PATCH /api/addresses/:id/default
export const setDefaultAddress = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const address = await prisma.address.findFirst({
            where: {
                id,
                userId,
            },
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        // Unset all defaults for this user
        await prisma.address.updateMany({
            where: { userId },
            data: { isDefault: false },
        });

        // Set this address as default
        const updatedAddress = await prisma.address.update({
            where: { id },
            data: { isDefault: true },
        });

        res.status(200).json({
            message: 'Default address updated',
            address: updatedAddress,
        });
    } catch (error) {
        console.error('Error setting default address:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
