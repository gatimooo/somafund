import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { ApplicationsService } from './applications.service';
import { ListApplicationsQueryDto } from './dto/list-applications-query.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';

// The two guards and the role sit on the class, so every route here is officer-only.
@Controller('admin/applications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OFFICER')
export class AdminApplicationsController {
  constructor(private applications: ApplicationsService) {}

  @Get()
  findAll(@Query() query: ListApplicationsQueryDto) {
    return this.applications.findAllForOfficer(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.applications.findOneForOfficer(id);
  }

  @Patch(':id/status')
  changeStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applications.changeStatus(id, dto, user.userId);
  }
}
