import prisma from '../config/db.js';

// GET ALL SETTINGS - GET /api/settings
export const getAllSettings = async (req, res) => {
    try {
        const settings = await prisma.setting.findMany({
            orderBy: { key: 'asc' },
        });

        // Convert to key-value object for easier frontend consumption
        const settingsObject = settings.reduce((acc, setting) => {
            let value = setting.value;
            
            // Parse value based on type
            try {
                switch (setting.type) {
                    case 'number':
                        value = parseFloat(value);
                        break;
                    case 'boolean':
                        value = value === 'true';
                        break;
                    case 'json':
                        value = JSON.parse(value);
                        break;
                    // 'string' stays as is
                }
            } catch (error) {
                console.warn(`Failed to parse setting ${setting.key}:`, error);
            }

            acc[setting.key] = value;
            return acc;
        }, {});

        res.status(200).json({
            data: settings,
            settings: settingsObject,
        });
    } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// GET SETTING BY KEY - GET /api/settings/:key
export const getSettingByKey = async (req, res) => {
    try {
        const { key } = req.params;

        const setting = await prisma.setting.findUnique({
            where: { key },
        });

        if (!setting) {
            return res.status(404).json({ message: 'Setting not found' });
        }

        // Parse value based on type
        let value = setting.value;
        try {
            switch (setting.type) {
                case 'number':
                    value = parseFloat(value);
                    break;
                case 'boolean':
                    value = value === 'true';
                    break;
                case 'json':
                    value = JSON.parse(value);
                    break;
            }
        } catch (error) {
            console.warn(`Failed to parse setting ${key}:`, error);
        }

        res.status(200).json({
            data: setting,
            value,
        });
    } catch (error) {
        console.error('Error fetching setting:', error);
        res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// CREATE SETTING - POST /api/settings
export const createSetting = async (req, res) => {
    try {
        const { key, value, type = 'string', description } = req.body;

        // Validation
        if (!key || value === undefined) {
            return res.status(400).json({
                message: 'Key and value are required',
            });
        }

        // Validate type
        const validTypes = ['string', 'number', 'boolean', 'json'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({
                message: 'Invalid type. Must be one of: string, number, boolean, json',
            });
        }

        // Check if key already exists
        const existing = await prisma.setting.findUnique({
            where: { key },
        });

        if (existing) {
            return res.status(409).json({
                message: `Setting with key "${key}" already exists`,
            });
        }

        // Convert value to string based on type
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

// UPDATE SETTING - PUT /api/settings/:key
export const updateSetting = async (req, res) => {
    try {
        const { key } = req.params;
        const { value, type, description } = req.body;

        // Check if setting exists
        const existing = await prisma.setting.findUnique({
            where: { key },
        });

        if (!existing) {
            return res.status(404).json({ message: 'Setting not found' });
        }

        const updateData = {};

        // Update value if provided
        if (value !== undefined) {
            const settingType = type || existing.type;
            
            // Convert value to string based on type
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

// DELETE SETTING - DELETE /api/settings/:key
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

// BULK UPDATE SETTINGS - PUT /api/settings/bulk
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
            // Check if setting exists
            const existing = await prisma.setting.findUnique({
                where: { key },
            });

            if (existing) {
                // Convert value to string based on type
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
