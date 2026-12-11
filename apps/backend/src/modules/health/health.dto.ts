import { ApiProperty } from '@nestjs/swagger';

export class LivenessStatus {
  @ApiProperty({ enum: ['ok'] })
  status!: 'ok';
}
