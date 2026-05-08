import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

/**
 * POST /api/payment-methods/seed
 * Seeds default payment methods (QRIS + USDT) if they don't already exist.
 * Requires admin authentication.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }

    const results = [];

    // Check if QRIS method exists
    const existingQris = await db.paymentMethod.findFirst({ where: { type: 'qris' } });
    if (!existingQris) {
      const qris = await db.paymentMethod.create({
        data: {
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
      });
      results.push({ action: 'created', method: qris });
    } else {
      results.push({ action: 'exists', method: existingQris });
    }

    // Check if USDT method exists
    const existingUsdt = await db.paymentMethod.findFirst({ where: { type: 'usdt' } });
    if (!existingUsdt) {
      const usdt = await db.paymentMethod.create({
        data: {
          type: 'usdt',
          name: 'USDT (TRC20)',
          accountNo: '',
          holderName: 'NEXVO',
          qrImage: '',
          iconUrl: '',
          color: '#26A17B',
          isActive: true,
          order: 2,
        },
      });
      results.push({ action: 'created', method: usdt });
    } else {
      results.push({ action: 'exists', method: existingUsdt });
    }

    // Check if crypto method exists
    const existingCrypto = await db.paymentMethod.findFirst({ where: { type: 'crypto' } });
    if (!existingCrypto) {
      const crypto = await db.paymentMethod.create({
        data: {
          type: 'crypto',
          name: 'USDT (TRC20)',
          accountNo: '',
          holderName: 'NEXVO',
          qrImage: '',
          iconUrl: '',
          color: '#26A17B',
          isActive: true,
          order: 3,
        },
      });
      results.push({ action: 'created', method: crypto });
    } else {
      results.push({ action: 'exists', method: existingCrypto });
    }

    return NextResponse.json({ success: true, data: results });
  } catch (error) {
    console.error('Seed payment methods error:', error);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
