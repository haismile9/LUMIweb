import {createClient} from "redis";

let redisClient = null;
let isConnecting = false;

const createRedisClient = () => {
    if (redisClient && redisClient.isReady) {
        return redisClient;
    }

    redisClient = createClient({
        url: process.env.REDIS_URL,
        password: process.env.REDIS_PASSWORD || undefined,
        socket: {
            reconnectStrategy: (retries) => {
                if (retries > 10) {
                    console.error('❌ Redis connection failed after 10 retries');
                    return new Error('Redis connection failed');
                }
                return Math.min(retries * 100, 3000);
            }
        }
    });

    redisClient.on('error', (err) => console.log('Redis Client Error', err));
    redisClient.on('connect', () => console.log('🔄 Redis client connecting...'));
    redisClient.on('ready', () => console.log('✅ Redis client ready'));
    redisClient.on('end', () => console.log('🔌 Redis client disconnected'));

    return redisClient;
};

export const connectRedis = async () => {
    if (isConnecting) {
        return redisClient;
    }

    try {
        isConnecting = true;
        
        if (!redisClient || !redisClient.isReady) {
            redisClient = createRedisClient();
            await redisClient.connect();
        }
        
        console.log('✅ Redis client connected');
        isConnecting = false;
        return redisClient;
    } catch (error) {
        isConnecting = false;
        console.error('❌ Redis connection failed:', error.message);
        throw error;
    }
};

const getRedisClient = async () => {
    if (!redisClient || !redisClient.isReady) {
        await connectRedis();
    }
    return redisClient;
};

export default getRedisClient;