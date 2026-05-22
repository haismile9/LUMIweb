import { IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class VoteReviewDto {
  @IsBoolean()
  @Type(() => Boolean)
  isHelpful: boolean;
}
