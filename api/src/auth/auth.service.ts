import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { isUniqueViolation } from '../common/prisma-errors';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const COST = 10;
// Compared against when the email is unknown, so "no such user" takes as long
// as "wrong password" and cannot be used to discover registered emails.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', COST);

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const password = await bcrypt.hash(dto.password, COST);
    try {
      // the role is never read from the request: new accounts are always APPLICANT
      const user = await this.prisma.user.create({
        data: { email: dto.email.toLowerCase(), name: dto.name.trim(), password },
      });
      return this.publicUser(user);
    } catch (e) {
      // insert and catch, never check-then-insert: two simultaneous sign-ups could both pass a check
      if (isUniqueViolation(e)) throw new ConflictException('Email already registered');
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    const valid = await bcrypt.compare(dto.password, user?.password ?? DUMMY_HASH);
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password');

    return {
      access_token: this.jwt.sign({ sub: user.id }),
      user: this.publicUser(user),
    };
  }

  publicUser(user: { id: number; email: string; name: string; role: string }) {
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  }
}
