import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { FundsService } from './funds.service';
import { ListFundsQueryDto } from './dto/list-funds-query.dto';

// Funds are public on purpose: transparency is the point of the app.
@Controller('funds')
export class FundsController {
  constructor(private funds: FundsService) {}

  @Get()
  findAll(@Query() query: ListFundsQueryDto) {
    return this.funds.findAll(query);
  }

  // declared before ':id' so "summary" is not parsed as an id
  @Get('summary')
  summary() {
    return this.funds.transparency();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.funds.findOne(id);
  }
}
