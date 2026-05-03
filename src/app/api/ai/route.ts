import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message || message.trim().length === 0) {
      return NextResponse.json({ success: false, error: 'Pesan tidak boleh kosong' }, { status: 400 });
    }

    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    const response = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Kamu adalah asisten AI NEXVO, platform manajemen aset digital berbasis komoditas (emas, perak, berlian, mineral). 
          
Tentang NEXVO:
- Platform manajemen aset digital modern
- Investasi komoditas: emas, perak, berlian, mineral
- Profit hingga 20% per periode
- Deposit via QRIS, withdraw ke rekening bank
- Sistem referral dengan bonus
- Minimal deposit Rp50.000
- Minimal withdraw Rp50.000
- Fee withdraw 10%
- Jam kerja withdraw: Senin-Jumat 08:00-17:00
- Produk: Emas Starter Pack (Rp100K, profit 8%), Silver Mining Portfolio (Rp500K, profit 11%), Gold Premium Asset (Rp1M, profit 15%), Diamond Elite Investment (Rp5M, profit 20%)

Jawab dalam Bahasa Indonesia dengan ramah, profesional, dan informatif. Jika ditanya di luar topik NEXVO, arahkan kembali ke platform.`,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      thinking: { type: 'disabled' },
    });

    const reply = response.choices?.[0]?.message?.content || 'Maaf, saya tidak dapat memproses permintaan Anda saat ini.';

    return NextResponse.json({
      success: true,
      data: {
        message: reply,
      },
    });
  } catch (error) {
    console.error('AI chat error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
