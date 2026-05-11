import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import * as path from 'path';
import { v7 as uuidv7 } from 'uuid';

@Injectable()
export class StorageService implements OnModuleInit {
  private minioClient: Minio.Client;
  private readonly bucketName: string;

  constructor(private configService: ConfigService) {
    const endPoint = this.configService.get<string>('S3_ENDPOINT') || 'http://localhost:9000';
    const accessKey = this.configService.get<string>('S3_ACCESS_KEY');
    const secretKey = this.configService.get<string>('S3_SECRET_KEY');

    // Parse endpoint
    const url = new URL(endPoint);
    
    this.minioClient = new Minio.Client({
      endPoint: url.hostname,
      port: parseInt(url.port) || (url.protocol === 'https:' ? 443 : 80),
      useSSL: url.protocol === 'https:',
      accessKey: accessKey,
      secretKey: secretKey,
    });

    this.bucketName = this.configService.get<string>('S3_BUCKET') || 'lumi';
  }

  async onModuleInit() {
    // Đảm bảo bucket chính tồn tại
    try {
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
        // Set policy cho phép đọc công khai (Public Read)
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetBucketLocation', 's3:ListBucket'],
              Resource: [`arn:aws:s3:::${this.bucketName}`],
            },
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucketName}/*`],
            },
          ],
        };
        await this.minioClient.setBucketPolicy(this.bucketName, JSON.stringify(policy));
      }
    } catch (error) {
      console.warn('⚠️  Storage Warning: Could not verify/create bucket. Check MinIO credentials.', error.message);
    }
  }

  /**
   * Upload file lên MinIO
   * @param file File từ Multer
   * @param folder Thư mục con (ví dụ: 'products', 'avatars')
   */
  async uploadFile(file: Express.Multer.File, folder: string = 'general'): Promise<string> {
    const fileName = `${folder}/${uuidv7()}${path.extname(file.originalname)}`;
    
    try {
      await this.minioClient.putObject(
        this.bucketName,
        fileName,
        file.buffer,
        file.size,
        { 'Content-Type': file.mimetype }
      );

      // Trả về URL để truy cập
      // Lưu ý: Trong thực tế bạn có thể trả về CDN URL hoặc Public URL từ config
      const publicUrl = this.configService.get<string>('S3_PUBLIC_URL');
      if (publicUrl && publicUrl !== 'https://cdn.yourdomain.com') {
        return `${publicUrl}/${this.bucketName}/${fileName}`;
      }

      // Mặc định trả về đường dẫn localhost của MinIO
      const endPoint = this.configService.get<string>('S3_ENDPOINT') || 'http://localhost:9000';
      return `${endPoint}/${this.bucketName}/${fileName}`;
    } catch (error) {
      throw new InternalServerErrorException('Lỗi khi upload file lên Storage: ' + error.message);
    }
  }

  async deleteFile(fileName: string): Promise<void> {
    try {
      // Nếu fileName là full URL, ta cần trích xuất object name
      const objectName = fileName.includes(this.bucketName) 
        ? fileName.split(`${this.bucketName}/`)[1] 
        : fileName;

      await this.minioClient.removeObject(this.bucketName, objectName);
    } catch (error) {
      console.error('Lỗi khi xóa file trên Storage:', error.message);
    }
  }
}
