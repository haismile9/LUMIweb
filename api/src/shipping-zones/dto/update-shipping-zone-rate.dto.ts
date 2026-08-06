import { PartialType } from '@nestjs/mapped-types';
import { CreateShippingZoneRateDto } from './create-shipping-zone-rate.dto';

export class UpdateShippingZoneRateDto extends PartialType(
  CreateShippingZoneRateDto,
) {}
