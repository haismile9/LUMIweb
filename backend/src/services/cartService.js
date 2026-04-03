import getRedisClient from "../config/redis.js";

const CART_PREFIX = "cart";
const CART_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

/**
 * Cart Service - Sử dụng Redis để quản lý cart
 * Ưu điểm:
 * - Nhanh hơn PostgreSQL 10-100x
 * - Tự động hết hạn (TTL)
 * - Không cần cleanup job
 */ 

/**
 * Chuẩn hóa identifier cho cart key.
 * Hỗ trợ cả legacy string (sessionId) và object.
 * @param {string|Object} identifier
 * @returns {{scope: string, value: string}}
 */
const normalizeIdentifier = (identifier) => {
    if (!identifier) {
        throw new Error("Cart identifier is required");
    }

    // Backward compatibility: getCart('session-id')
    if (typeof identifier === "string") {
        return { scope: "guest", value: identifier };
    }

    if (identifier.userId) {
        return { scope: "user", value: identifier.userId };
    }

    if (identifier.sessionId) {
        return { scope: "guest", value: identifier.sessionId };
    }

    if (identifier.cartId) {
        return { scope: "cart", value: identifier.cartId };
    }

    throw new Error("Cart identifier must include userId, sessionId, or cartId");
};

const getCartKey = (identifier) => {
    const { scope, value } = normalizeIdentifier(identifier);
    return `${CART_PREFIX}:${scope}:${value}`;
};

/**
 * Lấy cart theo userId/sessionId/cartId
 * @param {string|Object} identifier - sessionId (legacy) hoặc { userId | sessionId | cartId }
 * @return {Object} Cart object hoặc null nếu không tồn tại
 */
export const getCart = async (identifier) => {
    const redisClient = await getRedisClient();
    const cartKey = getCartKey(identifier);
    const cartData = await redisClient.get(cartKey);
    if (cartData) {
        return JSON.parse(cartData);
    }

    return null;
};

/**
 * Cập nhật cart theo userId/sessionId/cartId
 * @param {string|Object} identifier - sessionId (legacy) hoặc { userId | sessionId | cartId }
 * @param {Object} cart - Cart object
 */
export const updateCart = async (identifier, cart) => {
    const redisClient = await getRedisClient();
    const cartKey = getCartKey(identifier);
    await redisClient.setEx(cartKey, CART_TTL, JSON.stringify(cart));
};

/**
 * Xóa cart theo userId/sessionId/cartId
 * @param {string|Object} identifier - sessionId (legacy) hoặc { userId | sessionId | cartId }
 * @return {boolean} true nếu xóa thành công, false nếu cart không tồn tại
 */
export const deleteCart = async (identifier) => {
    const redisClient = await getRedisClient();
    const cartKey = getCartKey(identifier);
    const result = await redisClient.del(cartKey);
    return result === 1; // 1 nếu key bị xóa, 0 nếu key không tồn tại
};

/**
 * Di chuyển cart từ key cũ sang key mới (vd: guest -> user khi login).
 * @param {string|Object} fromIdentifier
 * @param {string|Object} toIdentifier
 * @returns {boolean}
 */
export const migrateCart = async (fromIdentifier, toIdentifier) => {
    const redisClient = await getRedisClient();
    const fromKey = getCartKey(fromIdentifier);
    const toKey = getCartKey(toIdentifier);

    const cartData = await redisClient.get(fromKey);
    if (!cartData) {
        return false;
    }

    await redisClient.multi().setEx(toKey, CART_TTL, cartData).del(fromKey).exec();
    return true;
};

/**
 * Merge cart cũ với cart mới (ví dụ khi user đăng nhập)
 * @param {Object} oldCart - Cart cũ (ví dụ từ cookie)
 * @param {Object} newCart - Cart mới (ví dụ từ database hoặc Redis)
 * @return {Object} Cart đã được merge
 */

export const mergeCarts = (oldCart, newCart) => {
    const sourceItems = Array.isArray(oldCart?.items) ? oldCart.items : [];
    const targetItems = Array.isArray(newCart?.items) ? [...newCart.items] : [];
    const mergedCart = {
        ...(newCart || {}),
        items: targetItems,
    };

    for (const item of sourceItems) {
        const existingItem = mergedCart.items.find(
            (i) =>
                i.productId === item.productId &&
                (i.variantId || null) === (item.variantId || null)
        );

        if (existingItem) {
            existingItem.quantity += item.quantity; // Cộng dồn số lượng
        } else {
            mergedCart.items.push(item); // Thêm item mới
        }
    }

    return mergedCart;
};
