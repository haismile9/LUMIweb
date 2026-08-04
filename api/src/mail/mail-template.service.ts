import { Injectable } from '@nestjs/common';

@Injectable()
export class MailTemplateService {
  /**
   * Builds a standardized HTML email template for the LUMI Eyewear brand.
   */
  buildHtmlTemplate(title: string, message: string, ctaText?: string, ctaUrl?: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #eaeaea; border-radius: 12px; background-color: #ffffff; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #f3f4f6; padding-bottom: 20px;">
          <h1 style="color: #1800AD; font-size: 28px; font-weight: 900; margin: 0; letter-spacing: 2px;">LUMI</h1>
          <p style="color: #6b7280; font-size: 14px; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px;">Eyewear</p>
        </div>
        <div style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
          <h2 style="font-size: 20px; color: #1800AD; margin-top: 0; margin-bottom: 16px;">${title}</h2>
          <p style="margin: 0;">${message}</p>
        </div>
        ${ctaText && ctaUrl ? `
        <div style="text-align: center; margin-top: 35px; margin-bottom: 35px;">
          <a href="${ctaUrl}" style="background-color: #FFDE59; color: #1800AD; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 16px; display: inline-block;">
            ${ctaText}
          </a>
        </div>
        ` : ''}
        <div style="border-top: 1px solid #f3f4f6; padding-top: 24px; color: #9ca3af; font-size: 13px; text-align: center; line-height: 1.5;">
          <p style="margin: 0;">Nếu bạn không yêu cầu hành động này, bạn có thể an tâm bỏ qua email này.</p>
          <p style="margin: 8px 0 0 0;">&copy; ${new Date().getFullYear()} LUMI Eyewear. All rights reserved.</p>
        </div>
      </div>
    `;
  }
}
