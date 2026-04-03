import prisma from '../../config/db.js';

/**
 * @desc    Tạo setting mới (Admin)
 * @route   POST /api/settings
 * @access  Admin
 */
export const createSetting = async (req, res) => {
    try {
        const { key, value, type = 'string', description } = req.body;

        if (!key || value === undefined) {
            return res.status(400).json({
                message: 'Key and value are required',
            });
        }

        const validTypes = ['string', 'number', 'boolean', 'json'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({
                message: 'Invalid type. Must be one of: string, number, boolean, json',
            });
        }

        const existing = await prisma.setting.findUnique({
            where: { key },
        });

        if (existing) {
            return res.status(409).json({
                message: `Setting with key "${key}" already exists`,
            });
        }

        let stringValue = value;
        if (type === 'json') {
            stringValue = JSON.stringify(value);
        } else if (type === 'boolean') {
            stringValue = value ? 'true' : 'false';
        } else {
            stringValue = String(value);
        }

        const setting = await prisma.setting.create({
            data: {
                key,
                value: stringValue,
                type,
                description,
            },
        });

        res.status(201).json({
            message: 'Setting created successfully',
            data: setting,
        });
    } catch (error) {
        console.error('Error creating setting:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật setting (Admin)
 * @route   PUT /api/settings/:key
 * @access  Admin
 */
export const updateSetting = async (req, res) => {
    try {
        const { key } = req.params;
        const { value, type, description } = req.body;

        const existing = await prisma.setting.findUnique({
            where: { key },
        });

        if (!existing) {
            return res.status(404).json({ message: 'Setting not found' });
        }

        const updateData = {};

        if (value !== undefined) {
            const settingType = type || existing.type;

            if (settingType === 'json') {
                updateData.value = JSON.stringify(value);
            } else if (settingType === 'boolean') {
                updateData.value = value ? 'true' : 'false';
            } else {
                updateData.value = String(value);
            }
        }

        if (type !== undefined) {
            const validTypes = ['string', 'number', 'boolean', 'json'];
            if (!validTypes.includes(type)) {
                return res.status(400).json({
                    message: 'Invalid type. Must be one of: string, number, boolean, json',
                });
            }
            updateData.type = type;
        }

        if (description !== undefined) updateData.description = description;

        const setting = await prisma.setting.update({
            where: { key },
            data: updateData,
        });

        res.status(200).json({
            message: 'Setting updated successfully',
            data: setting,
        });
    } catch (error) {
        console.error('Error updating setting:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Xóa setting (Admin)
 * @route   DELETE /api/settings/:key
 * @access  Admin
 */
export const deleteSetting = async (req, res) => {
    try {
        const { key } = req.params;

        const setting = await prisma.setting.findUnique({
            where: { key },
        });

        if (!setting) {
            return res.status(404).json({ message: 'Setting not found' });
        }

        await prisma.setting.delete({
            where: { key },
        });

        res.status(200).json({
            message: 'Setting deleted successfully',
        });
    } catch (error) {
        console.error('Error deleting setting:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * @desc    Cập nhật hàng loạt settings (Admin)
 * @route   PUT /api/settings/bulk
 * @access  Admin
 */
export const bulkUpdateSettings = async (req, res) => {
    try {
        const { settings } = req.body;

        if (!settings || typeof settings !== 'object') {
            return res.status(400).json({
                message: 'Settings object is required',
            });
        }

        const updates = [];

        for (const [key, value] of Object.entries(settings)) {
            const existing = await prisma.setting.findUnique({
                where: { key },
            });

            if (existing) {
                let stringValue = value;
                if (existing.type === 'json') {
                    stringValue = JSON.stringify(value);
                } else if (existing.type === 'boolean') {
                    stringValue = value ? 'true' : 'false';
                } else {
                    stringValue = String(value);
                }

                updates.push(
                    prisma.setting.update({
                        where: { key },
                        data: { value: stringValue },
                    })
                );
            }
        }

        await Promise.all(updates);

        res.status(200).json({
            message: `${updates.length} settings updated successfully`,
        });
    } catch (error) {
        console.error('Error bulk updating settings:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
