import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  async sendEmail(to: string, subject: string, html: string) {
    // Trong môi trường dev, chúng ta chỉ log ra console
    // Sau này bạn có thể tích hợp Nodemailer, SendGrid hoặc Amazon SES vào đây
    console.log('--- SENDING EMAIL ---');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Content: ${html}`);
    console.log('---------------------');
    
    return true;
  }
}
