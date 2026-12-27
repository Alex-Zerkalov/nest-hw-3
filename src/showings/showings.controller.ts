import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ParseObjectIdPipe } from '../common/object-id/object-id.js';
import { ErrorResponseDto } from '../common/error-response.dto.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsDto } from './dto/find-showings.dto.js';
import { ShowingPageDto } from './dto/showing-page.dto.js';
import { ShowingViewDto } from './dto/showing-view.dto.js';
import { ShowingDto } from './dto/showing.dto.js';
import { ShowingsService } from './showings.service.js';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showingsService: ShowingsService) {}

  @Post()
  @ApiOperation({ summary: 'Створити сеанс' })
  @ApiCreatedResponse({ type: ShowingDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Некоректні дані, або фільму чи залу не існує',
  })
  create(@Body() dto: CreateShowingDto) {
    return this.showingsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Отримати сторінку розкладу сеансів' })
  @ApiOkResponse({ type: ShowingPageDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Некоректний filmId, date, page, limit або sort',
  })
  findAll(@Query() query: FindShowingsDto) {
    return this.showingsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримати сеанс' })
  @ApiOkResponse({ type: ShowingViewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'id не є ObjectId (24 шістнадцяткові символи)',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.showingsService.findOneView(id);
  }
}
