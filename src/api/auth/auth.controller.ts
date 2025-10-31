import { Body, Controller, Post, UseGuards, Req, Get } from '@nestjs/common';
import { AuthService } from './auth.service';

import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { Request } from 'express';
import { ForgotPasswordDto, LoginDto, RefreshTokenDto, ResetPasswordDto } from './dto/create-auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signin')
  @ApiOperation({ summary: 'Sign in (returns access + refresh tokens)' })
  async signin(@Body() dto: LoginDto) {
    return this.auth.signIn(dto.email, dto.password);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh tokens' })
  async refresh(@Body() body: RefreshTokenDto & { userId?: string }) {
    // client should send userId along with refresh token; alternatively embed sub in rt and decode
    const { refreshToken, userId } = body as any;
    if (!userId) throw new Error('userId is required');
    return this.auth.refreshTokens(userId, refreshToken);
  }

  @Post('signout')
  @ApiOperation({ summary: 'Sign out (invalidate refresh token)' })
  async signout(@Body() body: { userId: string }) {
    return this.auth.signOut(body.userId);
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Start password reset (sends token)' })
  async forgot(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Complete password reset (provide token)' })
  async reset(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.email, dto.token, dto.newPassword);
  }

  // protected example endpoint
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get current user (protected)' })
  me(@Req() req: Request) {
    // JwtStrategy validate returns { userId, email }
    // you might want to load full user from DB
    return req.user;
  }
}
