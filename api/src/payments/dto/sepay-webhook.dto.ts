import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, IsOptional } from 'class-validator';

export class SePayWebhookDto {
  @ApiProperty({ description: 'ID giao dịch trên SePay' })
  @IsNumber()
  @IsNotEmpty()
  id: number;

  @ApiProperty({ description: 'Tên ngân hàng / Gateway' })
  @IsString()
  gateway: string;

  @ApiProperty({ description: 'Thời gian giao dịch' })
  @IsString()
  transactionDate: string;

  @ApiProperty({ description: 'Số tài khoản' })
  @IsString()
  accountNumber: string;

  @ApiProperty({ description: 'Tài khoản phụ' })
  @IsString()
  @IsOptional()
  subAccount?: string;

  @ApiProperty({ description: 'Mã code (thường null)' })
  @IsOptional()
  code?: string | null;

  @ApiProperty({ description: 'Nội dung chuyển khoản' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ description: 'Loại giao dịch (in / out)' })
  @IsString()
  transferType: string;

  @ApiProperty({ description: 'Số tiền giao dịch' })
  @IsNumber()
  @IsNotEmpty()
  transferAmount: number;

  @ApiProperty({ description: 'Số dư luỹ kế' })
  @IsNumber()
  @IsOptional()
  accumulated?: number;

  @ApiProperty({ description: 'Mã tham chiếu ngân hàng' })
  @IsString()
  referenceCode: string;
}
