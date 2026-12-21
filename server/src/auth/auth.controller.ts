import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService, type TokenPair } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard.js';
import type { RefreshTokenPayload } from './types.js';

const REFRESH_COOKIE = 'refresh_token';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Create a new account' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const { refreshToken, refreshExpiresAt, ...result } = await this.authService.register(dto);
    this.setRefreshCookie(res, refreshToken, refreshExpiresAt);
    return result;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { refreshToken, refreshExpiresAt, ...result } = await this.authService.login(dto);
    this.setRefreshCookie(res, refreshToken, refreshExpiresAt);
    return result;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtRefreshGuard)
  @ApiOperation({ summary: 'Rotate the refresh token and issue a new access token' })
  @ApiOkResponse({ description: 'New access token issued; refresh token rotated via cookie' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const payload = req.user as RefreshTokenPayload;
    const { refreshToken, refreshExpiresAt, ...result } = await this.authService.refresh(payload.sub, payload.jti);
    this.setRefreshCookie(res, refreshToken, refreshExpiresAt);
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtRefreshGuard)
  @ApiOperation({ summary: 'Revoke the current session' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const payload = req.user as RefreshTokenPayload;
    await this.authService.logout(payload.sub, payload.jti);
    const isProduction = this.config.get('NODE_ENV') === 'production';
    res.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      path: '/',
    });
  }

  private setRefreshCookie(res: Response, token: string, expiresAt: Date) {
    const isProduction = this.config.get('NODE_ENV') === 'production';
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      // Vercel (frontend) and Render (backend) are different sites, so the
      // refresh cookie must be SameSite=None in production to be sent on
      // cross-site fetches; that requires Secure, which browsers enforce
      // together with SameSite=None. Dev keeps Lax since localhost:5173 and
      // localhost:3000 are same-site.
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      expires: expiresAt,
      path: '/',
    });
  }
}

export type { TokenPair };
