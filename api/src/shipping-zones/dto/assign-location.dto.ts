import { IsString, Length } from 'class-validator';

export class AssignLocationDto {
  @IsString()
  @Length(1, 20)
  provinceCode: string;
}
