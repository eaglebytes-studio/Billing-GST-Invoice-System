import { BadRequestException, Body, ConflictException, Controller, Get, Headers, Post, UnauthorizedException } from '@nestjs/common'; import { AuthService } from './auth.service.js';
@Controller('auth') export class AuthController { constructor(private readonly auth=new AuthService()){}
 @Post('login') login(@Body() b:{email:string;password:string;tenantId?:string}){return this.auth.login(b.email,b.password,b.tenantId).catch(()=>{throw new UnauthorizedException('Invalid credentials')});}
 @Post('signup') async signup(@Body() b:{email:string;password:string;legalName:string;stateCode:string;address:string;gstin?:string}){try{return await this.auth.signup(b);}catch(e){if(e instanceof Error){if(e.message==='EMAIL_EXISTS')throw new ConflictException('Email is already registered');if(e.message==='GSTIN_EXISTS')throw new ConflictException('GSTIN is already registered');if(e.message.startsWith('INVALID_'))throw new BadRequestException(e.message.slice(8).replaceAll('_',' '));}throw e;}}
 @Post('refresh') refresh(@Body() b:{refreshToken:string}){return this.auth.refresh(b.refreshToken).catch(()=>{throw new UnauthorizedException('Invalid refresh token')});}
 @Post('logout') async logout(@Body() b:{refreshToken:string}){await this.auth.revoke(b.refreshToken);return {ok:true};}
 @Get('me') me(@Headers('authorization') h:string){try{return this.auth.me(this.auth.verify(h?.replace(/^Bearer /,'')).sub);}catch{throw new UnauthorizedException();}}
}
