import express from 'express';
import * as cartController from '../controllers/cartControllers.js';
import { optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Cart
 *   description: API quản lý giỏ hàng (Hybrid Redis + DB)
 */

/**
 * @swagger
 * /api/cart:
 *   get:
 *     summary: Lấy hoặc tạo giỏ hàng mới
 *     tags: [Cart]
 *     parameters:
 *       - in: query
 *         name: sessionId
 *         schema:
 *           type: string
 *       - in: query
 *         name: cartId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Thông tin giỏ hàng
 */
router.get('/', optionalAuth, cartController.getOrCreateCart);

/**
 * @swagger
 * /api/cart:
 *   post:
 *     summary: Tạo giỏ hàng mới
 *     tags: [Cart]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Giỏ hàng được tạo
 */
router.post('/', optionalAuth, cartController.createCart);

/**
 * @swagger
 * /api/cart/{cartId}/items:
 *   post:
 *     summary: Thêm sản phẩm vào giỏ hàng
 *     tags: [Cart]
 *     parameters:
 *       - in: path
 *         name: cartId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               productId:
 *                 type: string
 *               variantId:
 *                 type: string
 *               quantity:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Đã thêm vào giỏ
 */
router.post('/:cartId/items', cartController.addCartItem);

/**
 * @swagger
 * /api/cart/{cartId}/items/{itemId}:
 *   put:
 *     summary: Cập nhật số lượng sản phẩm trong giỏ
 *     tags: [Cart]
 *     parameters:
 *       - in: path
 *         name: cartId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantity:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 */
router.put('/:cartId/items/:itemId', cartController.updateCartItem);

/**
 * @swagger
 * /api/cart/{cartId}/items/{itemId}:
 *   delete:
 *     summary: Xóa sản phẩm khỏi giỏ hàng
 *     tags: [Cart]
 *     parameters:
 *       - in: path
 *         name: cartId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Đã xóa sản phẩm
 */
router.delete('/:cartId/items/:itemId', cartController.removeCartItem);

/**
 * @swagger
 * /api/cart/{cartId}:
 *   delete:
 *     summary: Xóa toàn bộ sản phẩm trong giỏ
 *     tags: [Cart]
 *     parameters:
 *       - in: path
 *         name: cartId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Giỏ hàng đã bị làm sạch
 */
router.delete('/:cartId', cartController.clearCart);

/**
 * @swagger
 * /api/cart/merge:
 *   post:
 *     summary: Gộp giỏ hàng session vào user cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionCartId:
 *                 type: string
 *               userCartId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Gộp thành công
 */
router.post('/merge', optionalAuth, cartController.mergeCarts);

export default router;
