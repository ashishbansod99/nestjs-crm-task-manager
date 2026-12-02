import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../auth/user.entity';
import { Customer } from './customer.entity';

export class CreateCustomerDto {
  @IsString()
  @Length(1, 100)
  @Matches(/\S/)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 150)
  @Matches(/\S/)
  company!: string;

  @IsString()
  @Length(1, 30)
  @Matches(/\S/)
  contact!: string;
}

@Controller('customers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class CustomersController {
  constructor(
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
  ) {}

  @Post()
  create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: CreateCustomerDto,
  ): Promise<Customer> {
    const customer = this.customers.create({
      name: dto.name.trim(),
      email: dto.email.toLowerCase(),
      company: dto.company.trim(),
      contact: dto.contact.trim(),
    });

    return this.customers.save(customer);
  }

  @Get()
  findAll(): Promise<Customer[]> {
    return this.customers.find({ order: { id: 'DESC' } });
  }
}