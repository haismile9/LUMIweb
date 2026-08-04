import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT');
    const secure = this.configService.get<string>('SMTP_SECURE') === 'true';
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });
  }

  async sendEmail(to: string, subject: string, html: string) {
    const fromAddress = this.configService.get<string>('SMTP_FROM');
    const storeName = this.configService.get<string>('STORE_NAME') || 'Lumi Eyewear';
    
    try {
      const info = await this.transporter.sendMail({
        from: `"${storeName}" <${fromAddress}>`,
        to,
        subject,
        html,
      });
      
      this.logger.log(`Email sent successfully to ${to}. MessageId: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Error sending email to ${to}:`, error);
      // We return false or throw error depending on how the application handles it.
      // Usually it's better to just log and return false so we don't break the user flow,
      // but if we want to inform the user, we throw. Since it's auth flow, throwing is good.
      throw error;
    }
  }
}
