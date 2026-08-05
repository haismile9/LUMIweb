import { Injectable, Logger } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { FormattedCart } from '../mappers/cart.mapper';

@Injectable()
export class CartCacheService {
  private readonly CART_PREFIX = 'cart';
  private readonly CART_TTL = 30 * 60; // 30 minutes
  private readonly logger = new Logger(CartCacheService.name);

  constructor(@InjectRedis() private readonly redis: Redis) {}

  getRedisKey(type: 'cartId' | 'userId' | 'sessionId', value: string): string {
    return `${this.CART_PREFIX}:${type}:${value}`;
  }

  async getCartFromCache(key: string): Promise<FormattedCart | null> {
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        try {
          return JSON.parse(cached) as FormattedCart;
        } catch (err) {
          this.logger.error(`Invalid cached cart payload for ${key}: ${err instanceof Error ? err.message : String(err)}`);
          await this.redis.del(key).catch(() => {});
        }
      }
    } catch (err) {
      this.logger.warn(`[Cart] Failed to get cart from Redis cache: ${err instanceof Error ? err.message : String(err)}`);
    }
    return null;
  }

  async syncToCache(formattedCart: FormattedCart | null, dbCartInfo: { id: string, userId: string | null, sessionId: string | null }): Promise<FormattedCart | null> {
    if (!formattedCart) return null;

    const keys = [this.getRedisKey('cartId', dbCartInfo.id)];

    if (dbCartInfo.userId) keys.push(this.getRedisKey('userId', dbCartInfo.userId));
    if (dbCartInfo.sessionId) keys.push(this.getRedisKey('sessionId', dbCartInfo.sessionId));

    try {
      const pipeline = this.redis.pipeline();
      for (const key of keys) {
        pipeline.setex(key, this.CART_TTL, JSON.stringify(formattedCart));
      }
      await pipeline.exec();
    } catch (err) {
      this.logger.error(`[Cart] Failed to sync cart to Redis: ${err instanceof Error ? err.message : String(err)}`);
    }
    return formattedCart;
  }

  async invalidateKeys(dbCartOrIds: { id?: string; userId?: string | null; sessionId?: string | null } | null) {
    if (!dbCartOrIds) return;
    const keys: string[] = [];
    if (dbCartOrIds.id) keys.push(this.getRedisKey('cartId', dbCartOrIds.id));
    if (dbCartOrIds.userId) keys.push(this.getRedisKey('userId', dbCartOrIds.userId));
    if (dbCartOrIds.sessionId) keys.push(this.getRedisKey('sessionId', dbCartOrIds.sessionId));
    if (keys.length === 0) return;
    try {
      const pipeline = this.redis.pipeline();
      for (const key of keys) {
        pipeline.del(key);
      }
      await pipeline.exec();
    } catch (err) {
      this.logger.error(`[Cart] Failed to invalidate redis keys: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
