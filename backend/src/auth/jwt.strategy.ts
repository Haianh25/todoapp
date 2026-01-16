import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Lấy token từ Header
      ignoreExpiration: false,
      secretOrKey: 'SUPER_SECRET_KEY', // Khóa bí mật (thực tế nên để trong .env)
    });
  }

  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email };
  }
}