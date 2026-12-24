import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { FreelanceClientService } from './freelance-client.service.js';
import { FreelanceProjectService } from './freelance-project.service.js';
import { CreateFreelanceClientDto } from './dto/create-freelance-client.dto.js';
import { UpdateFreelanceClientDto } from './dto/update-freelance-client.dto.js';
import { CreateFreelanceProjectDto } from './dto/create-freelance-project.dto.js';
import { UpdateFreelanceProjectDto } from './dto/update-freelance-project.dto.js';

@ApiTags('freelance')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('freelance')
export class FreelanceController {
  constructor(
    private readonly clients: FreelanceClientService,
    private readonly projects: FreelanceProjectService,
  ) {}

  @Get('clients')
  findAllClients(@CurrentUser() user: AuthenticatedUser) {
    return this.clients.findAll(user.id);
  }

  @Post('clients')
  createClient(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFreelanceClientDto) {
    return this.clients.create(user.id, dto);
  }

  @Patch('clients/:id')
  updateClient(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateFreelanceClientDto) {
    return this.clients.update(user.id, id, dto);
  }

  @Delete('clients/:id')
  removeClient(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.clients.remove(user.id, id);
  }

  @Get('projects')
  findAllProjects(@CurrentUser() user: AuthenticatedUser) {
    return this.projects.findAll(user.id);
  }

  @Post('projects')
  createProject(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFreelanceProjectDto) {
    return this.projects.create(user.id, dto);
  }

  @Patch('projects/:id')
  updateProject(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateFreelanceProjectDto) {
    return this.projects.update(user.id, id, dto);
  }

  @Delete('projects/:id')
  removeProject(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.projects.remove(user.id, id);
  }
}
