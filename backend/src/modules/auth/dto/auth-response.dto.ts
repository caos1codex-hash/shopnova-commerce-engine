import { ApiProperty } from '@nestjs/swagger';

class UserResponse {
  @ApiProperty() id: string;
  @ApiProperty() email: string;
  @ApiProperty() firstName: string;
  @ApiProperty() lastName: string;
  @ApiProperty() role: string;
  @ApiProperty() roleId: string;
  @ApiProperty({ type: [String] }) permissions: string[];
}

export class AuthResponseDto {
  @ApiProperty() accessToken: string;
  @ApiProperty() refreshToken: string;
  @ApiProperty({ type: UserResponse }) user: UserResponse;
}
