import {
  ConflictException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repo: Repository<UserEntity>,
  ) {}

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const email = dto.email.toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email ya registrado');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.repo.save(
      this.repo.create({ email, passwordHash, role: dto.role, isActive: true }),
    );
    return this.toDto(user);
  }

  async list(): Promise<UserResponseDto[]> {
    const users = await this.repo.find({ order: { createdAt: 'DESC' } });
    return users.map((u) => this.toDto(u));
  }

  async toggleActive(id: string): Promise<UserResponseDto> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} no encontrado`);
    user.isActive = !user.isActive;
    await this.repo.save(user);
    return this.toDto(user);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.repo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Contraseña actual incorrecta');

    if (currentPassword === newPassword) {
      throw new ConflictException('La nueva contraseña debe ser distinta');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await this.repo.save(user);
  }

  private toDto(u: UserEntity): UserResponseDto {
    return { id: u.id, email: u.email, role: u.role, isActive: u.isActive };
  }
}
