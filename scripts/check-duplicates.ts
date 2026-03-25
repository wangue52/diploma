import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Get all diplomas
  const diplomas = await prisma.diploma.findMany({
    select: {
      id: true,
      tenantId: true,
      studentMatricule: true,
      studentName: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' }
  });

  console.log(`Total diplomas: ${diplomas.length}`);

  // Group by tenantId + matricule
  const groups = new Map<string, typeof diplomas>();
  
  for (const d of diplomas) {
    const key = `${d.tenantId}_${d.studentMatricule}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(d);
  }

  // Find duplicates
  let duplicates = 0;
  const duplicatesToDelete: string[] = [];
  
  for (const [key, items] of groups) {
    if (items.length > 1) {
      console.log(`\nDuplicate: ${key}`);
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        console.log(`  ${i === 0 ? '[KEEP]' : '[DELETE]'} ${item.id}: ${item.studentName} (${item.createdAt.toISOString()})`);
        if (i > 0) {
          duplicatesToDelete.push(item.id);
        }
      }
      duplicates++;
    }
  }

  console.log(`\nTotal duplicate groups: ${duplicates}`);
  console.log(`Records to delete: ${duplicatesToDelete.length}`);

  if (duplicatesToDelete.length > 0) {
    console.log('\nDeleting duplicates...');
    await prisma.diploma.deleteMany({
      where: { id: { in: duplicatesToDelete } }
    });
    console.log('Deleted successfully!');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
