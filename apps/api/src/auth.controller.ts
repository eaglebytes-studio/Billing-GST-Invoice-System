import { Body, Controller, Get, Headers, Post, UnauthorizedException } from '@nestjs/common'; import { AuthService } from './auth.service.js';
@Controller('auth') export class AuthController { constructor(private readonly auth=new AuthService()){}
 @Post('login') login(@Body() b:{email:string;password:string;tenantId?:string}){return this.auth.login(b.email,b.password,b.tenantId).catch(()=>{throw new UnauthorizedException('Invalid credentials')});}
 @Post('refresh') refresh(@Body() b:{refreshToken:string}){return this.auth.refresh(b.refreshToken).catch(()=>{throw new UnauthorizedException('Invalid refresh token')});}
 @Post('logout') async logout(@Body() b:{refreshToken:string}){await this.auth.revoke(b.refreshToken);return {ok:true};}
 @Get('me') me(@Headers('authorization') h:string){try{return this.auth.me(this.auth.verify(h?.replace(/^Bearer /,'')).sub);}catch{throw new UnauthorizedException();}}
}
