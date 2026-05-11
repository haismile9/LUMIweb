import { Controller, Get, InternalServerErrorException } from '@nestjs/common';
import { AppService } from './app.service';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';

@ApiTags('App')
@Public()
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Kiểm tra trạng thái server' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('redis-test')
  @ApiOperation({ summary: 'Kiểm tra kết nối Redis chuyên sâu' })
  async testRedis() {
    try {
      // 1. Kiểm tra trạng thái ping
      const pingResponse = await this.redis.ping();
      
      // 2. Test ghi/đọc thực tế
      const testKey = 'lumi:health_check';
      const testValue = Date.now().toString();
      
      await this.redis.set(testKey, testValue, 'EX', 10);
      const retrievedValue = await this.redis.get(testKey);

      if (retrievedValue !== testValue) {
        throw new Error('Data integrity check failed');
      }

      return {
        status: 'ok',
        redis: {
          ping: pingResponse,
          write_read: 'success',
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      // Log lỗi ra console để debug
      console.error('Redis Health Check Failed:', error);
      
      throw new InternalServerErrorException({
        status: 'error',
        message: 'Không thể kết nối đến Redis',
        error: error.message,
      });
    }
  }
}
