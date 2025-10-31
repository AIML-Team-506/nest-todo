import { Injectable, UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import * as nodemailer from 'nodemailer';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private getAccessTokenPayload(user: any) {
    return { sub: user.id, email: user.email };
  }

  async signIn(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) throw new UnauthorizedException('Invalid credentials');

    const payload = this.getAccessTokenPayload(user);
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.get('JWT_ACCESS_TOKEN_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_TOKEN_EXPIRATION') || '15m',
    });

    const refreshToken = await this.signRefreshToken(user);

    // store hashed refresh token in DB (rotating)
    await this.usersService.setCurrentRefreshToken(refreshToken, user.id);

    return { accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name } };
  }

  private async signRefreshToken(user: any) {
    const payload = { sub: user.id, email: user.email };
    const token = await this.jwtService.signAsync(payload, {
      secret: this.config.get('JWT_REFRESH_TOKEN_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_TOKEN_EXPIRATION') || '7d',
    });
    return token;
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersService.getUserIfRefreshTokenMatches(refreshToken, userId);
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    const accessToken = await this.jwtService.signAsync({ sub: user.id, email: user.email }, {
      secret: this.config.get('JWT_ACCESS_TOKEN_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_TOKEN_EXPIRATION') || '15m',
    });

    const newRefreshToken = await this.signRefreshToken(user);
    await this.usersService.setCurrentRefreshToken(newRefreshToken, user.id);

    return { accessToken, refreshToken: newRefreshToken };
  }

  async signOut(userId: string) {
    await this.usersService.removeRefreshToken(userId);
    return { ok: true };
  }

  // Forgot password: generate token, store hash, send via email (or return token for dev)
  async forgotPassword(email: string) {
    const minutes = parseInt(this.config.get('PASSWORD_RESET_TOKEN_EXPIRATION_MINUTES') || '60', 10);
    const rawToken = await this.usersService.createPasswordResetToken(email, minutes);

    // Send email (optional): try to send using nodemailer if SMTP configured. If not configured, return token for dev.
    const smtpHost = this.config.get('SMTP_HOST');
    const smtpPort = this.config.get('SMTP_PORT')
    if (smtpHost) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(smtpPort) || 10,
          secure: false,
          auth: {
            user: this.config.get('SMTP_USER'),
            pass: this.config.get('SMTP_PASS'),
          },
        });

        const resetUrl = `${this.config.get('APP_FRONTEND_URL') || ''}/reset-password?email=${encodeURIComponent(email)}&token=${rawToken}`;

        await transporter.sendMail({
          from: this.config.get('EMAIL_FROM'),
          to: email,
          subject: 'Password reset request',
          text: `Use this token to reset your password: ${rawToken}\nOr click: ${resetUrl}`,
          html: `<p>Use this token to reset your password:</p><pre>${rawToken}</pre><p>Or click: <a href="${resetUrl}">${resetUrl}</a></p>`,
        });
        return { ok: true, message: 'Reset email sent' };
      } catch (err) {
        // if email sending fails, return token for dev (or throw)
        return { ok: false, message: 'Failed to send email', token: rawToken };
      }
    }

    // If no SMTP configured, return the token so developer can use it
    return { ok: true, token: rawToken };
  }

  async resetPassword(email: string, token: string, newPassword: string) {
    const user = await this.usersService.verifyPasswordResetToken(email, token);
    if (!user) throw new BadRequestException('Invalid or expired token');

    await this.usersService.resetPassword(user.id, newPassword);
    // optionally clear refresh tokens so attacker cannot reuse
    await this.usersService.removeRefreshToken(user.id);
    return { ok: true };
  }
}
