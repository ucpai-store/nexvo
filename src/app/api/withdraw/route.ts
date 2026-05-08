import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { getAllSettings, isWithinWorkingHours } from '@/lib/settings';
import { notifyBot } from '@/lib/bot-notification';

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    if (user.isSuspended) {
      return NextResponse.json({ success: false, error: 'Akun ditangguhkan' }, { status: 403 });
    }

    if (!user.isVerified) {
      return NextResponse.json({ success: false, error: 'Email belum diverifikasi. Silakan verifikasi email terlebih dahulu.' }, { status: 403 });
    }

    const body = await request.json();
    const { bankId, amount } = body;

    if (!bankId || !amount || amount <= 0) {
      return NextResponse.json({ success: false, error: 'Bank dan jumlah wajib diisi' }, { status: 400 });
    }

    const settings = await getAllSettings();

    // Check working hours
    if (!isWithinWorkingHours(settings)) {
      return NextResponse.json({ success: false, error: 'Penarikan hanya bisa dilakukan pada jam kerja (Senin-Jumat, 08:00-17:00)' }, { status: 400 });
    }

    // Check minimum withdrawal
    const minWithdraw = parseFloat(settings.min_withdraw || '50000');
    if (amount < minWithdraw) {
      return NextResponse.json({ success: false, error: `Minimum penarikan Rp ${minWithdraw.toLocaleString('id-ID')}` }, { status: 400 });
    }

    // Check user balance
    const fullUser = await db.user.findUnique({ where: { id: user.id } });
    if (!fullUser || fullUser.profitBalance < amount) {
      return NextResponse.json({ success: false, error: 'Saldo profit tidak mencukupi' }, { status: 400 });
    }

    // Verify bank account
    const bank = await db.bankAccount.findUnique({ where: { id: bankId } });
    if (!bank || bank.userId !== user.id) {
      return NextResponse.json({ success: false, error: 'Rekening bank tidak ditemukan' }, { status: 404 });
    }

    // Calculate fee
    const feePercent = parseFloat(settings.withdraw_fee || '10');
    const fee = Math.round(amount * (feePercent / 100));
    const netAmount = amount - fee;

    // Create withdrawal and deduct balance
    const withdrawal = await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { profitBalance: { decrement: amount } },
      });

      const newWithdrawal = await tx.withdrawal.create({
        data: {
          userId: user.id,
          bankId: bank.id,
          bankName: bank.bankName,
          accountNo: bank.accountNo,
          holderName: bank.holderName,
          amount,
          fee,
          netAmount,
          status: 'pending',
          note: '',
        },
      });

      return newWithdrawal;
    });

    // Notify WhatsApp bot about new withdrawal for admin approval
    await notifyBot('withdraw_pending', {
      withdrawalId: withdrawal.id,
      userId: user.id,
      userName: user.name || user.userId,
      whatsapp: fullUser?.whatsapp || '',
      amount,
      fee,
      netAmount,
      bankName: bank.bankName,
      accountNo: bank.accountNo,
      holderName: bank.holderName,
      status: 'pending',
    });

    return NextResponse.json({ success: true, data: withdrawal });
  } catch (error) {
    console.error('Create withdrawal error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const where: { userId: string; status?: string } = { userId: user.id };
    if (status) where.status = status;

    const [withdrawals, total] = await Promise.all([
      db.withdrawal.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.withdrawal.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: withdrawals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
