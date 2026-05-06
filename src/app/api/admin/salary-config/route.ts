import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest, logAdminAction } from '@/lib/auth';

// GET: Return current SalaryConfig
export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    let config = await db.salaryConfig.findFirst();

    // Create default config if none exists
    if (!config) {
      config = await db.salaryConfig.create({
        data: {
          minDirectRefs: 10,
          minGroupOmzet: 1000000,
          salaryAmount: 25000,
          isActive: true,
        },
      });
    }

    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    console.error('Get salary config error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

// PUT: Update SalaryConfig (admin only)
export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { minDirectRefs, minGroupOmzet, salaryAmount, isActive } = body;

    // Validate inputs
    if (minDirectRefs !== undefined && (typeof minDirectRefs !== 'number' || minDirectRefs < 0)) {
      return NextResponse.json(
        { success: false, error: 'Minimal referral langsung harus berupa angka positif' },
        { status: 400 }
      );
    }

    if (minGroupOmzet !== undefined && (typeof minGroupOmzet !== 'number' || minGroupOmzet < 0)) {
      return NextResponse.json(
        { success: false, error: 'Minimal omzet grup harus berupa angka positif' },
        { status: 400 }
      );
    }

    if (salaryAmount !== undefined && (typeof salaryAmount !== 'number' || salaryAmount < 0)) {
      return NextResponse.json(
        { success: false, error: 'Jumlah gaji harus berupa angka positif' },
        { status: 400 }
      );
    }

    // Get or create config
    let config = await db.salaryConfig.findFirst();

    const updateData: {
      minDirectRefs?: number;
      minGroupOmzet?: number;
      salaryAmount?: number;
      isActive?: boolean;
    } = {};

    if (minDirectRefs !== undefined) updateData.minDirectRefs = minDirectRefs;
    if (minGroupOmzet !== undefined) updateData.minGroupOmzet = minGroupOmzet;
    if (salaryAmount !== undefined) updateData.salaryAmount = salaryAmount;
    if (isActive !== undefined) updateData.isActive = isActive;

    if (config) {
      config = await db.salaryConfig.update({
        where: { id: config.id },
        data: updateData,
      });
    } else {
      config = await db.salaryConfig.create({
        data: {
          minDirectRefs: minDirectRefs ?? 10,
          minGroupOmzet: minGroupOmzet ?? 1000000,
          salaryAmount: salaryAmount ?? 25000,
          isActive: isActive ?? true,
        },
      });
    }

    // Log admin action
    await logAdminAction(
      admin.id,
      'UPDATE_SALARY_CONFIG',
      `Update konfigurasi gaji mingguan: minRef=${config.minDirectRefs}, minOmzet=${config.minGroupOmzet}, salary=${config.salaryAmount}, active=${config.isActive}`
    );

    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    console.error('Update salary config error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
