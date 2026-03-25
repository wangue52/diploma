import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create main tenant (MINESUP)
  const minesup = await prisma.tenant.upsert({
    where: { slug: 'minesup' },
    update: {},
    create: {
      name: 'Ministère de l\'Enseignement Supérieur',
      slug: 'minesup',
      type: 'MAIN',
      description: 'Ministère de l\'Enseignement Supérieur du Cameroun',
      contactEmail: 'contact@minesup.gov.cm',
      contactPhone: '+237 222 23 45 67',
      legalStatus: 'PUBLIC',
      registrationNumber: 'MINESUP/2024/001',
      maxUsers: 1000,
      maxDiplomas: 100000,
      storageQuotaMb: 50000,
    },
  });

  console.log('✅ Created MINESUP tenant');

  // Create universities
  const universities = await Promise.all([
    prisma.tenant.upsert({
      where: { slug: 'uy1' },
      update: {},
      create: {
        name: 'Université de Yaoundé I',
        slug: 'uy1',
        type: 'UNIVERSITY',
        description: 'Université de Yaoundé I - Ngoa Ekelle',
        contactEmail: 'rectorat@uy1.cm',
        contactPhone: '+237 222 22 12 34',
        legalStatus: 'PUBLIC',
        registrationNumber: 'UY1/1960/001',
        parentId: minesup.id,
        maxUsers: 500,
        maxDiplomas: 20000,
      },
    }),
    prisma.tenant.upsert({
      where: { slug: 'ud' },
      update: {},
      create: {
        name: 'Université de Douala',
        slug: 'ud',
        type: 'UNIVERSITY',
        description: 'Université de Douala',
        contactEmail: 'rectorat@ud.cm',
        contactPhone: '+237 233 40 12 34',
        legalStatus: 'PUBLIC',
        registrationNumber: 'UD/1977/001',
        parentId: minesup.id,
        maxUsers: 500,
        maxDiplomas: 20000,
      },
    }),
    prisma.tenant.upsert({
      where: { slug: 'polytech-douala' },
      update: {},
      create: {
        name: 'École Polytechnique de Douala',
        slug: 'polytech-douala',
        type: 'INSTITUTION',
        description: 'École Nationale Supérieure Polytechnique de Douala',
        contactEmail: 'direction@polytech-douala.cm',
        contactPhone: '+237 233 41 56 78',
        legalStatus: 'PUBLIC',
        registrationNumber: 'ENSPD/1980/001',
        parentId: minesup.id,
        maxUsers: 200,
        maxDiplomas: 5000,
      },
    }),
  ]);

  console.log(`✅ Created ${universities.length} universities`);

  // Create default SUPER_ADMIN user
  const passwordHash = await bcrypt.hash('minesup2024', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin.rectorat@minesup.cm' },
    update: {},
    create: {
      email: 'admin.rectorat@minesup.cm',
      passwordHash,
      name: 'Administrateur Général',
      role: 'SUPER_ADMIN',
      tenantId: minesup.id,
      isActive: true,
    },
  });

  console.log('✅ Created admin user: admin.rectorat@minesup.cm / minesup2024');

  // Create demo users for each university
  for (const university of universities) {
    const rectorPasswordHash = await bcrypt.hash('rector2024', 12);
    
    await prisma.user.upsert({
      where: { email: `rectorat@${university.slug}.cm` },
      update: {},
      create: {
        email: `rectorat@${university.slug}.cm`,
        passwordHash: rectorPasswordHash,
        name: `Recteur ${university.name}`,
        role: 'RECTOR',
        tenantId: university.id,
        isActive: true,
      },
    });
  }

  console.log('✅ Created rector users for universities (password: rector2024)');

  // Create signatories (linked to users)
  // First, create signatory users
  const signatoryPasswordHash = await bcrypt.hash('signataire2024', 12);
  
  const signatoryUsers = await Promise.all([
    prisma.user.upsert({
      where: { email: 'ministre@minesup.gov.cm' },
      update: {},
      create: {
        email: 'ministre@minesup.gov.cm',
        passwordHash: signatoryPasswordHash,
        name: 'Prof. Jacques Fame Ndongo',
        role: 'OFFICIAL_SIGNATORY',
        tenantId: minesup.id,
        isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'recteur@uy1.cm' },
      update: {},
      create: {
        email: 'recteur@uy1.cm',
        passwordHash: signatoryPasswordHash,
        name: 'Prof. Bruno Bekolo Ebe',
        role: 'OFFICIAL_SIGNATORY',
        tenantId: universities[0].id,
        isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'recteur@ud.cm' },
      update: {},
      create: {
        email: 'recteur@ud.cm',
        passwordHash: signatoryPasswordHash,
        name: 'Prof. Ibrahima Adamou',
        role: 'OFFICIAL_SIGNATORY',
        tenantId: universities[1].id,
        isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'directeur@polytech-douala.cm' },
      update: {},
      create: {
        email: 'directeur@polytech-douala.cm',
        passwordHash: signatoryPasswordHash,
        name: 'Prof. Samuel Nlouma',
        role: 'OFFICIAL_SIGNATORY',
        tenantId: universities[2].id,
        isActive: true,
      },
    }),
  ]);

  console.log('✅ Created signatory users (password: signataire2024)');

  // Create signatory profiles linked to users
  await Promise.all([
    prisma.signatory.create({
      data: {
        userId: signatoryUsers[0].id,
        title: 'Ministre de l\'Enseignement Supérieur',
        isActive: true,
        canSignBatch: true,
        order: 1,
      },
    }),
    prisma.signatory.create({
      data: {
        userId: signatoryUsers[1].id,
        title: 'Recteur de l\'Université de Yaoundé I',
        isActive: true,
        canSignBatch: true,
        order: 1,
      },
    }),
    prisma.signatory.create({
      data: {
        userId: signatoryUsers[2].id,
        title: 'Recteur de l\'Université de Douala',
        isActive: true,
        canSignBatch: true,
        order: 1,
      },
    }),
    prisma.signatory.create({
      data: {
        userId: signatoryUsers[3].id,
        title: 'Directeur de l\'École Polytechnique de Douala',
        isActive: true,
        canSignBatch: true,
        order: 1,
      },
    }),
  ]);

  console.log('✅ Created signatory profiles');

  // Create diploma templates
  for (const university of universities) {
    await prisma.diplomaTemplate.create({
      data: {
        tenantId: university.id,
        name: 'Modèle Standard',
        type: 'PRESTIGE',
        templateData: JSON.stringify({
          primaryColor: '#0a3d62',
          secondaryColor: '#b33939',
          fontFamily: 'times',
          showLogo: true,
          showQRCode: true,
        }),
        isActive: true,
      },
    });
  }

  console.log('✅ Created diploma templates');

  // Create sample diplomas
  const sampleDiplomas = [
    {
      studentMatricule: 'UY1-2024-001',
      studentName: 'Mballa Jean-Paul',
      studentFirstName: 'Jean-Paul',
      studentLastName: 'Mballa',
      dateOfBirth: new Date('1998-05-15'),
      placeOfBirth: 'Yaoundé',
      degreeType: 'Master',
      fieldOfStudy: 'Informatique',
      graduationDate: new Date('2024-07-15'),
      mention: 'Très Bien',
    },
    {
      studentMatricule: 'UY1-2024-002',
      studentName: 'Ngono Marie-Claire',
      studentFirstName: 'Marie-Claire',
      studentLastName: 'Ngono',
      dateOfBirth: new Date('1999-03-22'),
      placeOfBirth: 'Douala',
      degreeType: 'Licence',
      fieldOfStudy: 'Droit',
      graduationDate: new Date('2024-07-15'),
      mention: 'Bien',
    },
    {
      studentMatricule: 'UD-2024-001',
      studentName: 'Fouda Emmanuel',
      studentFirstName: 'Emmanuel',
      studentLastName: 'Fouda',
      dateOfBirth: new Date('1997-11-08'),
      placeOfBirth: 'Bafoussam',
      degreeType: 'Doctorat',
      fieldOfStudy: 'Sciences Économiques',
      graduationDate: new Date('2024-06-20'),
      mention: 'Très Honorable',
    },
    {
      studentMatricule: 'POLYTECH-2024-001',
      studentName: 'Atangana François',
      studentFirstName: 'François',
      studentLastName: 'Atangana',
      dateOfBirth: new Date('1998-08-30'),
      placeOfBirth: 'Garoua',
      degreeType: 'Master',
      fieldOfStudy: 'Génie Civil',
      graduationDate: new Date('2024-07-10'),
      mention: 'Bien',
    },
  ];

  for (const diploma of sampleDiplomas) {
    let tenantId = universities[0].id;
    if (diploma.studentMatricule.startsWith('UD')) tenantId = universities[1].id;
    if (diploma.studentMatricule.startsWith('POLYTECH')) tenantId = universities[2].id;

    await prisma.diploma.create({
      data: {
        tenantId,
        ...diploma,
        status: 'DRAFT',
        requiredSignatures: 2,
        signatureCount: 0,
        allSigned: false,
      },
    });
  }

  console.log(`✅ Created ${sampleDiplomas.length} sample diplomas`);

  // Create academic years for each university
  for (const university of universities) {
    // Current academic year
    await prisma.academicYear.create({
      data: {
        tenantId: university.id,
        name: '2024-2025',
        startDate: new Date('2024-09-01'),
        endDate: new Date('2025-08-31'),
        isActive: true,
        isCurrent: true,
      },
    });
    
    // Previous academic year
    await prisma.academicYear.create({
      data: {
        tenantId: university.id,
        name: '2023-2024',
        startDate: new Date('2023-09-01'),
        endDate: new Date('2024-08-31'),
        isActive: true,
        isCurrent: false,
      },
    });
  }

  console.log('✅ Created academic years for universities');

  // Create class levels for each university
  const defaultLevels = [
    // Licence
    { name: 'Licence 1', code: 'L1', level: 1, cycle: 'Licence', order: 1 },
    { name: 'Licence 2', code: 'L2', level: 2, cycle: 'Licence', order: 2 },
    { name: 'Licence 3', code: 'L3', level: 3, cycle: 'Licence', order: 3 },
    // Master
    { name: 'Master 1', code: 'M1', level: 1, cycle: 'Master', order: 4 },
    { name: 'Master 2', code: 'M2', level: 2, cycle: 'Master', order: 5 },
    // Doctorat
    { name: 'Doctorat 1', code: 'D1', level: 1, cycle: 'Doctorat', order: 6 },
    { name: 'Doctorat 2', code: 'D2', level: 2, cycle: 'Doctorat', order: 7 },
    { name: 'Doctorat 3', code: 'D3', level: 3, cycle: 'Doctorat', order: 8 },
  ];

  for (const university of universities) {
    await prisma.classLevel.createMany({
      data: defaultLevels.map(l => ({ ...l, tenantId: university.id })),
    });
  }

  console.log('✅ Created class levels for universities');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Comptes créés:');
  console.log('   ┌─────────────────────────────────┬──────────────────┐');
  console.log('   │ Email                            │ Mot de passe     │');
  console.log('   ├─────────────────────────────────┼──────────────────┤');
  console.log('   │ admin.rectorat@minesup.cm        │ minesup2024      │');
  console.log('   │ rectorat@uy1.cm                  │ rector2024       │');
  console.log('   │ rectorat@ud.cm                   │ rector2024       │');
  console.log('   │ rectorat@polytech-douala.cm      │ rector2024       │');
  console.log('   │ ministre@minesup.gov.cm          │ signataire2024   │');
  console.log('   │ recteur@uy1.cm                   │ signataire2024   │');
  console.log('   │ recteur@ud.cm                    │ signataire2024   │');
  console.log('   │ directeur@polytech-douala.cm     │ signataire2024   │');
  console.log('   └─────────────────────────────────┴──────────────────┘');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
