import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcryptjs';
import { UpdateUserDto } from './dto/update-user.dto';
import { randomBytes } from 'crypto';
import { User } from 'src/entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async create(dto: CreateUserDto) {
    const exists = await this.repo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already in use');

    const salt = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(dto.password, salt);
    const user = this.repo.create({
      email: dto.email.toLowerCase(),
      name: dto.name,
      password: hashed,
    });
    return this.repo.save(user);
  }

  findAll() {
    return this.repo.find({ select: ['id', 'email', 'name', 'isActive', 'createdAt'] });
  }

  async findOneById(id: string) {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException('User not found');
    return u;
  }

  async findByEmail(email: string) {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.findOneById(id);
    Object.assign(user, dto);
    return this.repo.save(user);
  }

  async remove(id: string) {
    const user = await this.findOneById(id);
    await this.repo.remove(user);
    return { deleted: true };
  }

  // save hashed refresh token
  async setCurrentRefreshToken(refreshToken: string, userId: string) {
    const hashed = await bcrypt.hash(refreshToken, 12);
    await this.repo.update({ id: userId }, { currentHashedRefreshToken: hashed });
  }

  async removeRefreshToken(userId: string) {
    await this.repo.update({ id: userId }, { currentHashedRefreshToken: null });
  }

  // verify refresh token matches hashed value in db
  async getUserIfRefreshTokenMatches(refreshToken: string, userId: string) {
    const user = await this.findOneById(userId);
    if (!user || !user.currentHashedRefreshToken) return null;
    const matches = await bcrypt.compare(refreshToken, user.currentHashedRefreshToken);
    if (matches) return user;
    return null;
  }

  // create a password reset token, save its hash and expiry
  async createPasswordResetToken(userEmail: string, expiresMinutes: number) {
    const user = await this.findByEmail(userEmail);
    if (!user) throw new NotFoundException('No account for that email');

    // generate a secure random token (send raw to user; store hash)
    const token = randomBytes(32).toString('hex'); // 64 chars
    const hash = await bcrypt.hash(token, 12);
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    user.resetPasswordTokenHash = hash;
    user.resetPasswordExpiresAt = expiresAt;
    await this.repo.save(user);
    return token;
  }

  // verify provided reset token and expiry
  async verifyPasswordResetToken(email: string, token: string) {
    const user = await this.findByEmail(email);
    if (!user || !user.resetPasswordTokenHash || !user.resetPasswordExpiresAt) return false;
    if (user.resetPasswordExpiresAt < new Date()) return false;
    const ok = await bcrypt.compare(token, user.resetPasswordTokenHash);
    return ok ? user : false;
  }

  async resetPassword(userId: string, newPassword: string) {
    const salt = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(newPassword, salt);
    await this.repo.update({ id: userId }, {
      password: hashed,
      resetPasswordTokenHash: null,
      resetPasswordExpiresAt: null,
    });
  }
}
