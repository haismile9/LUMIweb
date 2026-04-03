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
