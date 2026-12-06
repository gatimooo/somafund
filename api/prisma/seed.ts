import { PrismaClient, FundType, ResourceKind } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const daysFromNow = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

function requireStrongPassword(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 12) {
    throw new Error(`${name} must be set to a password of at least 12 characters`);
  }
  return value;
}

async function main() {
  const officerPassword = requireStrongPassword('SEED_OFFICER_PASSWORD');
  const applicantPassword = requireStrongPassword('SEED_APPLICANT_PASSWORD');

  // children first, so foreign keys are never violated
  await prisma.applicationEvent.deleteMany();
  await prisma.application.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.fund.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      email: 'officer@somafund.example',
      name: 'Grace Officer',
      password: await bcrypt.hash(officerPassword, 10),
      role: 'OFFICER',
    },
  });
  await prisma.user.create({
    data: {
      email: 'applicant@somafund.example',
      name: 'Brian Applicant',
      password: await bcrypt.hash(applicantPassword, 10),
      role: 'APPLICANT',
    },
  });

  // Amounts are whole Kenya shillings (KES). Loan and lab funds carry no money.
  const funds = [
    {
      title: 'TVET Term Stipend',
      description: 'A termly living stipend for learners at registered TVET institutions who show financial need.',
      type: FundType.STIPEND, budgetTotal: 600000, maxAward: 12000, deadline: daysFromNow(45),
    },
    {
      title: 'National Exam Fee Support',
      description: 'Covers registration and sitting fees for national technical and professional exams.',
      type: FundType.EXAM_FEE, budgetTotal: 400000, maxAward: 6500, deadline: daysFromNow(30),
    },
    {
      title: 'Women in Technical Trades Bursary',
      description: 'Supports women training in electrical, plumbing, welding, ICT and other technical trades.',
      type: FundType.STIPEND, budgetTotal: 500000, maxAward: 20000, deadline: daysFromNow(60),
    },
    {
      title: 'Data Bundle Learning Grant',
      description: 'Monthly data support for learners who study online and cannot afford internet access.',
      type: FundType.STIPEND, budgetTotal: 150000, maxAward: 3000, deadline: daysFromNow(21),
    },
    {
      title: 'Toolkit and Materials Support',
      description: 'Helps learners buy the tools and practical materials their course requires.',
      type: FundType.STIPEND, budgetTotal: 250000, maxAward: 8000, deadline: daysFromNow(50),
    },
    {
      title: 'Final-Year Project Materials Grant',
      description: 'Funds components and materials for a final-year or capstone project.',
      type: FundType.STIPEND, budgetTotal: 200000, maxAward: 10000, deadline: daysFromNow(75),
    },
    {
      title: 'Alumni Laptop Loan Programme',
      description: 'Borrow a laptop donated by alumni for a fixed period. Approved borrowers can book a laptop slot.',
      type: FundType.DEVICE_LOAN, budgetTotal: 0, maxAward: 0, deadline: daysFromNow(90),
    },
    {
      title: 'Shared Computer Lab Access',
      description: 'Priority access to the shared computer labs for learners without a device at home.',
      type: FundType.LAB_ACCESS, budgetTotal: 0, maxAward: 0, deadline: daysFromNow(90),
    },
  ];
  await prisma.fund.createMany({
    data: funds.map((f) => ({ ...f, budgetRemaining: f.budgetTotal })),
  });

  await prisma.resource.createMany({
    data: [
      { name: 'Computer Lab A', kind: ResourceKind.LAB, description: '20 workstations with internet' },
      { name: 'Computer Lab B', kind: ResourceKind.LAB, description: '12 workstations, quiet study room' },
      { name: 'Loan Laptop 01', kind: ResourceKind.DEVICE, description: 'Donated laptop, 8 GB RAM' },
      { name: 'Loan Laptop 02', kind: ResourceKind.DEVICE, description: 'Donated laptop, 8 GB RAM' },
      { name: 'Loan Laptop 03', kind: ResourceKind.DEVICE, description: 'Donated laptop, 16 GB RAM' },
    ],
  });

  console.log('Seed complete: 2 users (1 officer), 8 funds, 5 resources');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
