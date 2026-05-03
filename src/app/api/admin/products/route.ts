import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    // Return ALL products including inactive/stopped (unlike public /api/products)
    const products = await db.product.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    console.error('Get admin products error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { name, price, duration, estimatedProfit, quota, description, banner, profitRate, isActive } = body;

    if (!name || !price || !duration || !estimatedProfit || !quota) {
      return NextResponse.json({ success: false, error: 'Field wajib: name, price, duration, estimatedProfit, quota' }, { status: 400 });
    }

    const product = await db.product.create({
      data: {
        name,
        price: parseFloat(String(price)),
        duration: parseInt(String(duration)),
        estimatedProfit: parseFloat(String(estimatedProfit)),
        quota: parseInt(String(quota)),
        description: description || '',
        banner: banner || '',
        profitRate: parseFloat(String(profitRate || 0)),
        isActive: isActive !== undefined ? isActive : true,
        isStopped: false,
      },
    });

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, price, duration, estimatedProfit, quota, description, banner, profitRate, isActive, isStopped } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID produk wajib diisi' }, { status: 400 });
    }

    const existingProduct = await db.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return NextResponse.json({ success: false, error: 'Produk tidak ditemukan' }, { status: 404 });
    }

    const data: {
      name?: string; price?: number; duration?: number; estimatedProfit?: number;
      quota?: number; description?: string; banner?: string; profitRate?: number;
      isActive?: boolean; isStopped?: boolean;
    } = {};

    if (name !== undefined) data.name = name;
    if (price !== undefined) data.price = parseFloat(String(price));
    if (duration !== undefined) data.duration = parseInt(String(duration));
    if (estimatedProfit !== undefined) data.estimatedProfit = parseFloat(String(estimatedProfit));
    if (quota !== undefined) data.quota = parseInt(String(quota));
    if (description !== undefined) data.description = description;
    if (banner !== undefined) data.banner = banner;
    if (profitRate !== undefined) data.profitRate = parseFloat(String(profitRate));
    if (isActive !== undefined) data.isActive = isActive;
    if (isStopped !== undefined) data.isStopped = isStopped;

    const updatedProduct = await db.product.update({ where: { id }, data });

    return NextResponse.json({ success: true, data: updatedProduct });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    // Try to get ID from body first, then from searchParams
    let id: string | null = null;
    try {
      const body = await request.json();
      id = body.id || null;
    } catch {
      // Body is not JSON, try searchParams
    }
    if (!id) {
      const { searchParams } = new URL(request.url);
      id = searchParams.get('id');
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID produk wajib diisi' }, { status: 400 });
    }

    const existingProduct = await db.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return NextResponse.json({ success: false, error: 'Produk tidak ditemukan' }, { status: 404 });
    }

    await db.product.delete({ where: { id } });

    return NextResponse.json({ success: true, data: { message: 'Produk berhasil dihapus' } });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
