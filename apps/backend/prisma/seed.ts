import { PrismaClient, SystemRole, BoardRole, TaskStatus, TaskPriority } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminHash = await bcrypt.hash('Admin123!', 10);
  const userHash = await bcrypt.hash('Password1!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@ticketboard.io' },
    update: {},
    create: {
      email: 'admin@ticketboard.io',
      username: 'admin',
      passwordHash: adminHash,
      role: SystemRole.ADMIN,
      emailVerified: true,
      profile: { create: { displayName: 'Admin User' } },
    },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@ticketboard.io' },
    update: {},
    create: {
      email: 'alice@ticketboard.io',
      username: 'alice',
      passwordHash: userHash,
      emailVerified: true,
      profile: { create: { displayName: 'Alice Johnson' } },
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@ticketboard.io' },
    update: {},
    create: {
      email: 'bob@ticketboard.io',
      username: 'bob',
      passwordHash: userHash,
      emailVerified: true,
      profile: { create: { displayName: 'Bob Smith' } },
    },
  });

  const existingBoard = await prisma.board.findFirst({
    where: { name: 'Launch Plan', ownerId: alice.id },
  });
  if (existingBoard) {
    console.log('✅ Seed already applied, skipping board creation.');
    return;
  }

  const board = await prisma.board.create({
    data: {
      name: 'Launch Plan',
      description: 'Demo board to track our launch tasks.',
      ownerId: alice.id,
      members: {
        create: [
          { userId: alice.id, role: BoardRole.OWNER },
          { userId: bob.id, role: BoardRole.MEMBER },
          { userId: admin.id, role: BoardRole.ADMIN },
        ],
      },
    },
  });

  const tasks = [
    { title: 'Design landing page', status: TaskStatus.PENDING,   priority: TaskPriority.HIGH,   assigneeId: alice.id, position: 0 },
    { title: 'Write API contract',  status: TaskStatus.PENDING,   priority: TaskPriority.MEDIUM, assigneeId: bob.id,   position: 1 },
    { title: 'Set up CI pipeline',  status: TaskStatus.ONGOING,   priority: TaskPriority.HIGH,   assigneeId: admin.id, position: 0 },
    { title: 'Implement auth flow', status: TaskStatus.ONGOING,   priority: TaskPriority.URGENT, assigneeId: alice.id, position: 1 },
    { title: 'Pitch deck v1',       status: TaskStatus.SUBMITTED, priority: TaskPriority.MEDIUM, assigneeId: bob.id,   position: 0 },
    { title: 'Domain purchase',     status: TaskStatus.COMPLETE,  priority: TaskPriority.LOW,    assigneeId: admin.id, position: 0 },
  ];

  for (const t of tasks) {
    await prisma.task.create({
      data: {
        ...t,
        boardId: board.id,
        reporterId: alice.id,
        description: `Auto-seeded task: ${t.title}`,
        labels: ['seed'],
      },
    });
  }

  console.log('✅ Seed complete.');
  console.log('   admin@ticketboard.io / Admin123!');
  console.log('   alice@ticketboard.io / Password1!');
  console.log('   bob@ticketboard.io   / Password1!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
