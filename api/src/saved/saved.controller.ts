import { Controller, Delete, Get, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { SavedService } from './saved.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';

@Controller('saved')
@UseGuards(JwtAuthGuard)
export class SavedController {
  constructor(private saved: SavedService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.saved.list(user.userId);
  }

  @Put(':fundId')
  save(@Param('fundId', ParseIntPipe) fundId: number, @CurrentUser() user: AuthUser) {
    return this.saved.save(user.userId, fundId);
  }

  @Delete(':fundId')
  remove(@Param('fundId', ParseIntPipe) fundId: number, @CurrentUser() user: AuthUser) {
    return this.saved.remove(user.userId, fundId);
  }
}
