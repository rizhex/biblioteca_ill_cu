import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from '../../infrastructure/persistence/typeorm/entities/user.entity';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserRole } from '../../infrastructure/persistence/typeorm/entities/user.model';
import { JwtPayload } from '../../infrastructure/jwt/jwt-payload.interface';

const VALID_PROJECTS = ['tesoro-digecu', 'atlas'];
const ADMIN_CREATABLE_ROLES = [UserRole.Editor, UserRole.Invitado];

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

  async create(currentUser: JwtPayload, dto: CreateUserDto): Promise<UserResponseDto> {
    const email = dto.email.toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email ya registrado');
    }

    const isSuper = currentUser.role === UserRole.SuperAdmin;
    let project: string | null = dto.project ?? null;
    let role: UserRole = dto.role;

    if (isSuper) {
      // super_admin puede cualquier rol y project (o null si el rol es super_admin)
      if (dto.project && !VALID_PROJECTS.includes(dto.project)) {
        throw new BadRequestException(`Proyecto inválido: ${dto.project}. Válidos: ${VALID_PROJECTS.join(', ')}`);
      }
      if (role === UserRole.SuperAdmin) project = null;
    } else {
      // admin de proyecto: solo editor/invitado de su proyecto
      if (!ADMIN_CREATABLE_ROLES.includes(role)) {
        throw new ForbiddenException('Admin solo puede crear editors e invitados');
      }
      project = currentUser.project ?? null;
      if (!project) throw new ForbiddenException('Admin sin proyecto asignado');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.repo.save(
      this.repo.create({ email, passwordHash, role, project, isActive: true }),
    );
    return this.toDto(user);
  }

  async list(currentUser: JwtPayload): Promise<UserResponseDto[]> {
    const isSuper = currentUser.role === UserRole.SuperAdmin;
    const where = isSuper ? {} : { project: currentUser.project ?? '__none__' };
    const users = await this.repo.find({ where, order: { createdAt: 'DESC' } });
    return users.map((u) => this.toDto(u));
  }

  async toggleActive(currentUser: JwtPayload, id: string): Promise<UserResponseDto> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} no encontrado`);
    const isSuper = currentUser.role === UserRole.SuperAdmin;
    if (!isSuper && user.project !== currentUser.project) {
      throw new ForbiddenException('No puedes gestionar usuarios de otro proyecto');
    }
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

  async update(id: string, dto: UpdateUserDto): Promise<UserResponseDto> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} no encontrado`);
    if (dto.role !== undefined) {
      user.role = dto.role;
      // si pasa a super_admin, project debe ser null
      if (dto.role === UserRole.SuperAdmin) user.project = null;
    }
    if (dto.project !== undefined) {
      if (dto.project !== null && !VALID_PROJECTS.includes(dto.project)) {
        throw new BadRequestException(`Proyecto inválido: ${dto.project}. Válidos: ${VALID_PROJECTS.join(', ')}`);
      }
      user.project = dto.project;
    }
    await this.repo.save(user);
    return this.toDto(user);
  }

  private toDto(u: UserEntity): UserResponseDto {
    return { id: u.id, email: u.email, role: u.role, project: u.project ?? null, isActive: u.isActive };
  }
}
