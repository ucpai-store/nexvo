import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Deleting all existing banners...');
  const deleted = await prisma.banner.deleteMany({});
  console.log(`Deleted ${deleted.count} banners`);

  console.log('Inserting 4 new banners...');
  const banners = await prisma.banner.createMany({
    data: [
      {
        title: 'Selamat Datang di NEXVO',
        subtitle: 'Platform Investasi Digital #1',
        description: 'NEXVO menghadirkan solusi investasi digital berbasis komoditas yang aman, transparan, dan menguntungkan. Mulai perjalanan investasi Anda dengan profit harian 10% terukur dan sistem keamanan berlapis.',
        ctaText: 'Mulai Sekarang',
        ctaLink: 'register',
        image: '/images/banner-1.jpg',
        order: 1,
        isActive: true,
      },
      {
        title: 'Profit Harian 10%',
        subtitle: 'Investasi Cerdas, Hasil Maksimal',
        description: 'Dapatkan profit harian 10% selama 90 hari kontrak. Modal kembali setelah kontrak berakhir. Mulai dari Rp 100.000 saja!',
        ctaText: 'Lihat Paket',
        ctaLink: 'paket',
        image: '/images/banner-2.jpg',
        order: 2,
        isActive: true,
      },
      {
        title: 'Bonus Sponsor 5 Level',
        subtitle: 'Ajak Teman, Raih Bonus',
        description: 'Dapatkan bonus sponsor hingga 5 level: 10%, 5%, 4%, 3%, 2%. Semakin banyak referral, semakin besar bonus Anda!',
        ctaText: 'Lihat Jaringan',
        ctaLink: 'network',
        image: '/images/banner-3.jpg',
        order: 3,
        isActive: true,
      },
      {
        title: 'Keamanan Terjamin',
        subtitle: 'Aset Anda Terlindungi',
        description: 'Platform dilindungi enkripsi SSL/TLS 256-bit dengan sistem autentikasi berlapis. Investasi Anda aman bersama NEXVO.',
        ctaText: 'Pelajari Lebih',
        ctaLink: 'products',
        image: '/images/banner-4.jpg',
        order: 4,
        isActive: true,
      },
    ],
  });

  console.log(`Inserted ${banners.count} banners`);

  // Verify
  const allBanners = await prisma.banner.findMany({ orderBy: { order: 'asc' } });
  console.log('\nCurrent banners in database:');
  for (const b of allBanners) {
    console.log(`  [${b.order}] ${b.title} | image: ${b.image} | active: ${b.isActive}`);
  }
}

main()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
