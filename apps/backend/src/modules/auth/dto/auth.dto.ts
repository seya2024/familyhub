/**
 * FamilyHub - apps/backend/src/modules/auth/dto/auth.dto.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

/** export class definition. */
export class RegisterDto {
  @IsEmail({}, { message: 'Please enter a valid email address' })
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  @MinLength(2)
  displayName!: string;

  @IsString()
  phone!: string;

  @IsString()
  dateOfBirth!: string;
}

/** export class definition. */
export class LoginDto {
  @IsString()
  email!: string; // identifier: email or phone number

  @IsString()
  password!: string;
}

/** export class definition. */
export class RefreshDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}


/** Google Identity Services credential (ID token). */
export class GoogleAuthDto {
  @IsString()
  credential!: string;
}
