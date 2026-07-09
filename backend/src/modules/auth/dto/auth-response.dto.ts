import { ApiProperty } from '@nestjs/swagger';
import { AuthenticatedUser } from '../../../common/interfaces';

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  user: AuthenticatedUser;
}
