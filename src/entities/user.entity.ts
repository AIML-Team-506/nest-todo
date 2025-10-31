import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 191 })
  email: string;

  @Column({ length: 191 })
  name: string;

  // hashed password
  @Column({ nullable: false })
  password: string;

  // hashed refresh token (if any)
  @Column({ type: 'text', nullable: true })
  currentHashedRefreshToken?: string | null;

  // password reset token hash and expiry
  @Column({ type: 'text', nullable: true })
  resetPasswordTokenHash?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  resetPasswordExpiresAt?: Date | null;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
