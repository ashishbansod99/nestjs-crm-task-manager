import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsString, Length, Matches } from 'class-validator';
import { QueryFailedError, Repository } from 'typeorm';
import type { PublicUser } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles, RolesGuard } from './roles.guard';
import { User, UserRole } from './user.entity';

export class UpdateUserNameDto {
  @IsString()
  @Length(1, 100)
  @Matches(/\S/)
  name!: string;
}

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  @Get()
  list(): Promise<PublicUser[]> {
    return this.users.find({
      select: { id: true, name: true, email: true, role: true },
      order: { id: 'ASC' },
    });
  }

  @Patch(':id')
  async updateName(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: UpdateUserNameDto,
  ): Promise<PublicUser> {
    const result = await this.users.update(id, { name: dto.name.trim() });
    if (!result.affected) {
      throw new NotFoundException('User not found');
    }

    const user = await this.users.findOne({
      where: { id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    try {
      const result = await this.users.delete({ id, role: UserRole.USER });

      if (!result.affected) {
        throw new NotFoundException('Regular user not found');
      }
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === 'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException('Reassign the user’s tasks before deleting');
      }
      throw error;
    }
  }
}