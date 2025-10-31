import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(config: ConfigService) {
    const secret = config.get<string>('JWT_ACCESS_TOKEN_SECRET');
    if (!secret) {
        throw new Error('JWT_ACCESS_TOKEN_SECRET is not defined');
    }

    super({
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        ignoreExpiration: false,
        secretOrKey: secret,
    });
    }

  // payload shape: { sub: userId, email, ... }
  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email };
  }
}
