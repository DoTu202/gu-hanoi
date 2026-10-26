import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

// Expo push tokens look like ExponentPushToken[xxxx] (older: ExpoPushToken[xxxx]).
const EXPO_PUSH_TOKEN_PATTERN = /^Expo(nent)?PushToken\[[^\]]+\]$/;

export class RegisterDeviceDto {
  @IsString()
  @MaxLength(255)
  @Matches(EXPO_PUSH_TOKEN_PATTERN, { message: 'Push token không hợp lệ' })
  token: string;

  @IsIn(['ios', 'android'])
  platform: 'ios' | 'android';
}

export class UnregisterDeviceDto {
  @IsString()
  @MaxLength(255)
  token: string;
}

export class MarkNotificationsReadDto {
  // Omit to mark every notification as read.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  ids?: string[];
}
