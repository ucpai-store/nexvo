import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding database...');

  // Create default admin
  const existingAdmin = await prisma.admin.findFirst();
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('nexvo12$', 10);
    await prisma.admin.create({
      data: {
        username: 'TKA1$NEK',
        email: 'gsnsakti@gmail.com',
        password: hashedPassword,
        name: 'Super Admin',
        role: 'super_admin',
      },
    });
    console.log('✅ Default admin created (username: TKA1$NEK, email: gsnsakti@gmail.com)');
  } else {
    console.log('⏭️ Admin already exists');
  }

  // Create default system settings
  const defaultSettings = [
    { key: 'min_withdraw', value: '50000' },
    { key: 'withdraw_fee', value: '10' },
    { key: 'work_start', value: '08:00' },
    { key: 'work_end', value: '17:00' },
    { key: 'referral_bonus', value: '10000' },
    { key: 'cashback', value: '0' },
    { key: 'total_members', value: '0' },
    { key: 'total_transactions', value: '0' },
    { key: 'uptime', value: '99.9' },
    { key: 'satisfaction', value: '98' },
  ];

  for (const setting of defaultSettings) {
    await prisma.systemSettings.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log('✅ Default system settings created');

  // Create sample banners
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'Selamat Datang di NEXVO',
          subtitle: 'Platform Manajemen Aset Digital #1',
          description: 'Mulai investasi digital Anda bersama NEXVO dan dapatkan profit harian yang menarik.',
          ctaText: 'Mulai Sekarang',
          ctaLink: '/products',
          image: '/placeholder-banner.jpg',
          order: 1,
          isActive: true,
        },
        {
          title: 'Bonus Referral Besar',
          subtitle: 'Ajak Teman, Dapatkan Bonus',
          description: 'Dapatkan bonus Rp 10.000 untuk setiap teman yang bergabung menggunakan kode referral Anda.',
          ctaText: 'Lihat Detail',
          ctaLink: '/referral',
          image: '/placeholder-banner.jpg',
          order: 2,
          isActive: true,
        },
      ],
    });
    console.log('✅ Sample banners created');
  }

  // Create sample products
  const productCount = await prisma.product.count();
  if (productCount === 0) {
    await prisma.product.createMany({
      data: [
        {
          name: 'Starter Pack',
          price: 100000,
          duration: 30,
          estimatedProfit: 8000,
          quota: 100,
          description: 'Paket investasi pemula dengan profit harian stabil. Cocok untuk memulai perjalanan investasi digital Anda.',
          profitRate: 8,
          isActive: true,
          isStopped: false,
        },
        {
          name: 'Silver Pack',
          price: 500000,
          duration: 30,
          estimatedProfit: 45000,
          quota: 50,
          description: 'Paket Silver dengan profit lebih tinggi. Ideal untuk investor yang ingin pertumbuhan moderat.',
          profitRate: 9,
          isActive: true,
          isStopped: false,
        },
        {
          name: 'Gold Pack',
          price: 1000000,
          duration: 30,
          estimatedProfit: 100000,
          quota: 30,
          description: 'Paket premium Gold dengan profit optimal. Untuk investor yang serius dalam pertumbuhan aset digital.',
          profitRate: 10,
          isActive: true,
          isStopped: false,
        },
        {
          name: 'Platinum Pack',
          price: 5000000,
          duration: 30,
          estimatedProfit: 550000,
          quota: 10,
          description: 'Paket eksklusif Platinum dengan profit maksimal. Keistimewaan untuk investor kelas atas.',
          profitRate: 11,
          isActive: true,
          isStopped: false,
        },
      ],
    });
    console.log('✅ Sample products created');
  }

  // Create payment methods (QRIS and USDT only)
  const paymentMethodCount = await prisma.paymentMethod.count();
  if (paymentMethodCount === 0) {
    await prisma.paymentMethod.createMany({
      data: [
        {
          type: 'qris',
          name: 'QRIS',
          accountNo: '',
          holderName: 'NEXVO',
          qrImage: '',
          iconUrl: '',
          color: '#E31E24',
          isActive: true,
          order: 1,
        },
        {
          type: 'crypto',
          name: 'USDT (TRC20)',
          accountNo: 'TYourTRC20WalletAddressHere',
          holderName: 'NEXVO',
          qrImage: '',
          iconUrl: '',
          color: '#26A17B',
          isActive: true,
          order: 2,
        },
      ],
    });
    console.log('✅ Payment methods created (QRIS + USDT)');
  } else {
    console.log('⏭️ Payment methods already exist');
  }

  // Create investment packages
  const packageCount = await prisma.investmentPackage.count();
  if (packageCount === 0) {
    await prisma.investmentPackage.createMany({
      data: [
        { name: 'Paket 100K', amount: 100000, profitRate: 10, contractDays: 90, isActive: true, order: 1 },
        { name: 'Paket 500K', amount: 500000, profitRate: 10, contractDays: 90, isActive: true, order: 2 },
        { name: 'Paket 1M', amount: 1000000, profitRate: 10, contractDays: 90, isActive: true, order: 3 },
        { name: 'Paket 2.5M', amount: 2500000, profitRate: 10, contractDays: 90, isActive: true, order: 4 },
        { name: 'Paket 5M', amount: 5000000, profitRate: 10, contractDays: 90, isActive: true, order: 5 },
        { name: 'Paket 10M', amount: 10000000, profitRate: 10, contractDays: 90, isActive: true, order: 6 },
      ],
    });
    console.log('✅ Investment packages created');
  } else {
    console.log('⏭️ Investment packages already exist');
  }

  // Create WhatsApp admin
  const waAdminCount = await prisma.whatsAppAdmin.count();
  if (waAdminCount === 0) {
    await prisma.whatsAppAdmin.create({
      data: {
        name: 'Admin CS 1',
        phone: '6281234567890',
        isActive: true,
        order: 1,
      },
    });
    console.log('✅ Default WhatsApp admin created');
  }

  console.log('🎉 Seeding complete!');
}

seed()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
