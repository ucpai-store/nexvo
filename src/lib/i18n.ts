import { useCallback } from 'react';
import { useLangStore } from '@/stores/lang-store';
import type { Language } from '@/stores/lang-store';

type TranslationKeys = {
  common: {
    loading: string;
    error: string;
    success: string;
    retry: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    noData: string;
    confirm: string;
    back: string;
    next: string;
    submit: string;
    close: string;
    copy: string;
    copied: string;
    share: string;
    download: string;
    upload: string;
    viewAll: string;
    processing: string;
    allFieldsRequired: string;
    networkError: string;
    operationFailed: string;
  };
  auth: {
    login: string;
    register: string;
    logout: string;
    whatsapp: string;
    email: string;
    password: string;
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
    forgotPassword: string;
    noAccount: string;
    hasAccount: string;
    loginSuccess: string;
    registerSuccess: string;
    otpVerification: string;
    enterOtp: string;
    resendOtp: string;
    referralCode: string;
    referralCodeOptional: string;
    loginSubtitle: string;
    registerSubtitle: string;
    whatsappOrEmail: string;
    enterWhatsappOrEmail: string;
    enterPassword: string;
    minChars: string;
    passwordMismatch: string;
    passwordNotMatch: string;
    registerNow: string;
    signIn: string;
    adminPanel: string;
    strengthWeak: string;
    strengthMedium: string;
    strengthStrong: string;
    passwordStrength: string;
    haveCode: string;
    hide: string;
    registering: string;
    whatsappNumber: string;
    emailAddress: string;
    validWhatsApp: string;
    validEmail: string;
  };
  dashboard: {
    title: string;
    mainBalance: string;
    profitBalance: string;
    totalDeposit: string;
    totalWithdraw: string;
    totalProfit: string;
    level: string;
    activeAssets: string;
    recentActivity: string;
    memberSince: string;
    quickNav: string;
    noActivity: string;
    depositBtn: string;
    withdrawBtn: string;
    buyProduct: string;
    investment: string;
    bonus: string;
    profit: string;
    success: string;
    completed: string;
    pending: string;
    failed: string;
    loadFailed: string;
    tryAgain: string;
    active: string;
    perDay: string;
    viewAll: string;
  };
  products: {
    title: string;
    investmentProducts: string;
    filter: string;
    all: string;
    gold: string;
    silver: string;
    diamond: string;
    duration: string;
    estProfit: string;
    quota: string;
    quotaFilled: string;
    remaining: string;
    buyNow: string;
    viewDetail: string;
    noProducts: string;
    noCategory: string;
    selectProduct: string;
    perDay: string;
    days: string;
  };
  paket: {
    title: string;
    investmentPackages: string;
    dailyProfit: string;
    contract: string;
    contractDays: string;
    capitalReturn: string;
    investNow: string;
    confirmInvest: string;
    investSuccess: string;
    totalProfit: string;
    bonusStructure: string;
    sponsorBonus: string;
    levelBonus: string;
    rewardBonus: string;
    solarNetwork: string;
    selectPackage: string;
    confirmInvestTitle: string;
    balanceDeduct: string;
    insufficientBalance: string;
    packageLabel: string;
    modal: string;
    contractLabel: string;
    yourBalance: string;
    remainingBalance: string;
    cancel: string;
    depositInvest: string;
    investSuccessTitle: string;
    investSuccessDesc: string;
    viewMyAssets: string;
    noPackages: string;
    totalProfitDays: string;
    fromReferral: string;
    basedOnGroupOmzet: string;
    basedOnGroupOmzet2: string;
    networkBonus: string;
  };
  assets: {
    title: string;
    myAssets: string;
    investNew: string;
    activeAsset: string;
    totalCapital: string;
    profitPerDay: string;
    totalProfit: string;
    modal: string;
    contractProgress: string;
    daysRemaining: string;
    estimatedReturn: string;
    lastProfit: string;
    statusActive: string;
    statusCompleted: string;
    statusStopped: string;
    statusCancelled: string;
    noAssets: string;
    investmentPackage: string;
    product: string;
    contract: string;
    profitRate: string;
    endDate: string;
    daysLeft: string;
    all: string;
    investment: string;
    products: string;
    viewPackages: string;
    startInvesting: string;
    loadFailed: string;
    tryAgain: string;
  };
  deposit: {
    title: string;
    topUpBalance: string;
    paymentMethod: string;
    bankTransfer: string;
    eWallet: string;
    qris: string;
    crypto: string;
    usdt: string;
    amount: string;
    minDeposit: string;
    uploadProof: string;
    proofOptional: string;
    submitDeposit: string;
    depositHistory: string;
    accountNo: string;
    holderName: string;
    scanQR: string;
    balanceSufficient: string;
    payFromBalance: string;
    productPayment: string;
    investmentPayment: string;
    back: string;
    totalPayment: string;
    sufficientBalance: string;
    sufficientBalanceDesc: string;
    paymentAmount: string;
    uploadTransfer: string;
    maxFileSize: string;
    depositSuccess: string;
    depositProductSuccess: string;
    depositInvestSuccess: string;
    depositPending: string;
    minDepositAmount: string;
    selectPayment: string;
    uploadFailed: string;
    noPaymentMethods: string;
    noDepositHistory: string;
    uploadProofLabel: string;
    bankAccountNo: string;
    eWalletAccount: string;
    atName: string;
    scanQRDesc: string;
    pay: string;
    deposit: string;
    quantity: string;
    contractDays: string;
    buyProduct: string;
    invest: string;
    loadFailed: string;
    tryAgain: string;
  };
  withdraw: {
    title: string;
    withdrawFunds: string;
    bankAccount: string;
    addBank: string;
    noBankAccount: string;
    fee: string;
    netAmount: string;
    minWithdraw: string;
    outsideHours: string;
    workingHours: string;
    withdrawHistory: string;
    selectBank: string;
    withdrawAmount: string;
    profitBalance: string;
    amount: string;
    adminFee: string;
    received: string;
    noBankYet: string;
    addBankFirst: string;
    addBankBtn: string;
    selectBankAccount: string;
    minWithFee: string;
    insufficientProfit: string;
    withdrawSuccess: string;
    noWithdrawHistory: string;
    weekdaysOnly: string;
    hoursOnly: string;
    loadFailed: string;
    tryAgain: string;
  };
  history: {
    title: string;
    transactionHistory: string;
    all: string;
    deposit: string;
    withdrawal: string;
    purchase: string;
    investment: string;
    bonus: string;
    profit: string;
    noTransactions: string;
    loadFailed: string;
    tryAgain: string;
    product: string;
    wd: string;
    allActivity: string;
    success: string;
    completed: string;
    pending: string;
    failed: string;
    cancelled: string;
    stopped: string;
    buyProduct: string;
  };
  referral: {
    title: string;
    inviteFriends: string;
    yourCode: string;
    yourLink: string;
    copyLink: string;
    shareVia: string;
    totalReferrals: string;
    bonusEarned: string;
    teamList: string;
    level: string;
    noTeam: string;
    shareCode: string;
    copied: string;
    copyFailed: string;
    directInvite: string;
    level1Invite: string;
    level2Invite: string;
    level3Invite: string;
    level4Invite: string;
    referralLevel: string;
    bonusReferral: string;
    shareViaWhatsApp: string;
    loadFailed: string;
    tryAgain: string;
  };
  network: {
    title: string;
    solarNetwork: string;
    groupOmzet: string;
    directReferrals: string;
    totalNetwork: string;
    levelDetail: string;
    bonusSummary: string;
    totalSponsorBonus: string;
    totalLevelBonus: string;
    totalRewardBonus: string;
    milestone: string;
    referralList: string;
    networkVisualization: string;
    atCenter: string;
    totalMembers: string;
    detailPerLevel: string;
    infoOmzetBonus: string;
    bonusSummaryDesc: string;
    fromInvestmentReferral: string;
    basedOnOmzet: string;
    milestoneAchievement: string;
    milestoneDesc: string;
    achieveTarget: string;
    noMilestone: string;
    clickToView: string;
    noMembers: string;
    inviteFriendsNow: string;
    members: string;
    omzetGroup: string;
    sponsorBonusRate: string;
    levelBonusRate: string;
    achieved: string;
    bonusReceived: string;
    referral: string;
    loadFailed: string;
    tryAgain: string;
    copyCode: string;
    codeCopied: string;
    copyFailed: string;
    networkUnavailable: string;
    omzet: string;
  };
  bank: {
    title: string;
    addBank: string;
    editBank: string;
    bankName: string;
    accountNo: string;
    holderName: string;
    primary: string;
    noBanks: string;
    bankExample: string;
    enterAccountNo: string;
    namePerBook: string;
    saveBank: string;
    addBtn: string;
    deleteBank: string;
    deleteConfirm: string;
    deleted: string;
    updated: string;
    added: string;
    allFieldsRequired: string;
    loadFailed: string;
    tryAgain: string;
  };
  settings: {
    title: string;
    changeName: string;
    changeWhatsapp: string;
    changePassword: string;
    saveName: string;
    saveWhatsapp: string;
    changePasswordBtn: string;
    logoutAccount: string;
    profileInfo: string;
    whatsapp: string;
    mainBalance: string;
    totalDeposit: string;
    totalProfit: string;
    nameRequired: string;
    nameUpdated: string;
    whatsappRequired: string;
    whatsappUpdated: string;
    avatarUpdated: string;
    avatarUploadFailed: string;
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
    passwordMin6: string;
    passwordMismatch: string;
    passwordUpdated: string;
    bankAccount: string;
    referral: string;
    notSet: string;
    nameEmpty: string;
    loadFailed: string;
  };
  ai: {
    assistant: string;
    online: string;
    typeMessage: string;
    greeting: string;
    error: string;
    connectionError: string;
  };
  nav: {
    home: string;
    dashboard: string;
    products: string;
    paket: string;
    assets: string;
    deposit: string;
    withdraw: string;
    history: string;
    referral: string;
    network: string;
    bank: string;
    settings: string;
    download: string;
    wallet: string;
    profile: string;
    logout: string;
    salaryBonus: string;
    matchingBonus: string;
  };
  landing: {
    welcome: string;
    subtitle: string;
    aboutTitle: string;
    aboutSubtitle: string;
    howItWorks: string;
    easySteps: string;
    statistics: string;
    liveActivity: string;
    testimonials: string;
    startNow: string;
    viewProducts: string;
    security: string;
    dailyProfit: string;
    fastTransaction: string;
    globalAccess: string;
    trusted: string;
    cuttingEdge: string;
    registerStep: string;
    verifyStep: string;
    depositStep: string;
    selectProduct: string;
    monitorProfit: string;
    totalMembers: string;
    totalTransactions: string;
    uptime: string;
    satisfaction: string;
    aboutNexvo: string;
    digitalPlatform: string;
    trustedInIndonesia: string;
    startInvestNow: string;
    viewAllProducts: string;
    noProductsAvailable: string;
    recentTransactions: string;
    monitorRealTime: string;
    noRecentActivity: string;
    whatTheySay: string;
    realTestimonials: string;
    featuredProducts: string;
    choosePackage: string;
    choosePackageDesc: string;
    minutesToStart: string;
    serverUptime: string;
    onlineSupport: string;
    sslEncryption: string;
    verificationProcess: string;
    quotaFilled: string;
    remaining: string;
    days: string;
    estProfit: string;
    viewDetail: string;
    duration: string;
  };
  admin: {
    mainGroup: string;
    managementGroup: string;
    transactionGroup: string;
    systemGroup: string;
    contentGroup: string;
    securityGroup: string;
    otherGroup: string;
    systemOnline: string;
    adminPanel: string;
    logout: string;
  };
  otp: {
    title: string;
    subtitle: string;
    verifyBtn: string;
    resendOtp: string;
    sentTo: string;
  };
  salary: {
    title: string;
    subtitle: string;
    eligibility: string;
    eligible: string;
    notEligible: string;
    directRefs: string;
    groupOmzet: string;
    required: string;
    current: string;
    salaryAmount: string;
    perWeek: string;
    claimSalary: string;
    claimSuccess: string;
    alreadyClaimed: string;
    notEligibleMsg: string;
    salaryHistory: string;
    weekNumber: string;
    year: string;
    amount: string;
    status: string;
    paid: string;
    noHistory: string;
    totalEarned: string;
    lastClaimed: string;
    neverClaimed: string;
    loadFailed: string;
    tryAgain: string;
    claiming: string;
  };
  matching: {
    title: string;
    subtitle: string;
    leftLeg: string;
    rightLeg: string;
    leftOmzet: string;
    rightOmzet: string;
    members: string;
    weakerLeg: string;
    matchedOmzet: string;
    potentialBonus: string;
    levelRates: string;
    level: string;
    rate: string;
    bonus: string;
    claimMatching: string;
    claimSuccess: string;
    noBonus: string;
    matchingHistory: string;
    noHistory: string;
    totalEarned: string;
    loadFailed: string;
    tryAgain: string;
    claiming: string;
    binaryTree: string;
  };
};

const translations: Record<Language, TranslationKeys> = {
  id: {
    common: {
      loading: 'Memuat...',
      error: 'Terjadi kesalahan',
      success: 'Berhasil',
      retry: 'Coba Lagi',
      save: 'Simpan',
      cancel: 'Batal',
      delete: 'Hapus',
      edit: 'Edit',
      add: 'Tambah',
      search: 'Cari',
      noData: 'Tidak ada data',
      confirm: 'Konfirmasi',
      back: 'Kembali',
      next: 'Selanjutnya',
      submit: 'Kirim',
      close: 'Tutup',
      copy: 'Salin',
      copied: 'Disalin',
      share: 'Bagikan',
      download: 'Unduh',
      upload: 'Unggah',
      viewAll: 'Lihat Semua',
      processing: 'Memproses...',
      allFieldsRequired: 'Semua field harus diisi',
      networkError: 'Terjadi kesalahan jaringan',
      operationFailed: 'Operasi gagal',
    },
    auth: {
      login: 'Masuk',
      register: 'Daftar',
      logout: 'Keluar',
      whatsapp: 'WhatsApp',
      email: 'Email',
      password: 'Password',
      oldPassword: 'Password Lama',
      newPassword: 'Password Baru',
      confirmPassword: 'Konfirmasi Password',
      forgotPassword: 'Lupa Password',
      noAccount: 'Belum punya akun?',
      hasAccount: 'Sudah punya akun?',
      loginSuccess: 'Selamat datang kembali!',
      registerSuccess: 'Akun berhasil dibuat! Selamat datang di NEXVO.',
      otpVerification: 'Verifikasi OTP',
      enterOtp: 'Masukkan kode OTP',
      resendOtp: 'Kirim ulang OTP',
      referralCode: 'Kode Referral',
      referralCodeOptional: 'Masukkan kode referral (opsional)',
      loginSubtitle: 'Masuk untuk mengakses platform NEXVO',
      registerSubtitle: 'Daftar akun baru di platform NEXVO',
      whatsappOrEmail: 'WhatsApp / Email',
      enterWhatsappOrEmail: 'Nomor WhatsApp atau Email',
      enterPassword: 'Masukkan password',
      minChars: 'Minimal 6 karakter',
      passwordMismatch: 'Password tidak cocok',
      passwordNotMatch: 'Konfirmasi password tidak cocok',
      registerNow: 'Daftar Sekarang',
      signIn: 'Masuk',
      adminPanel: 'Admin Panel',
      strengthWeak: 'Lemah',
      strengthMedium: 'Sedang',
      strengthStrong: 'Kuat',
      passwordStrength: 'Kekuatan',
      haveCode: 'Punya kode?',
      hide: 'Sembunyikan',
      registering: 'Mendaftar...',
      whatsappNumber: 'Nomor WhatsApp',
      emailAddress: 'Alamat Email',
      validWhatsApp: 'Masukkan nomor WhatsApp yang valid',
      validEmail: 'Masukkan email yang valid',
    },
    dashboard: {
      title: 'Dashboard',
      mainBalance: 'Saldo Utama',
      profitBalance: 'Saldo Profit',
      totalDeposit: 'Total Deposit',
      totalWithdraw: 'Total Withdraw',
      totalProfit: 'Total Profit',
      level: 'Level',
      activeAssets: 'Aset Aktif',
      recentActivity: 'Aktivitas Terbaru',
      memberSince: 'Member sejak',
      quickNav: 'Navigasi Cepat',
      noActivity: 'Belum ada aktivitas',
      depositBtn: 'Deposit',
      withdrawBtn: 'Withdraw',
      buyProduct: 'Beli Produk',
      investment: 'Investasi',
      bonus: 'Bonus',
      profit: 'Profit',
      success: 'Berhasil',
      completed: 'Selesai',
      pending: 'Pending',
      failed: 'Gagal',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
      active: 'Aktif',
      perDay: '/hari',
      viewAll: 'Lihat Semua',
    },
    products: {
      title: 'Produk',
      investmentProducts: 'Produk Investasi',
      filter: 'Filter',
      all: 'Semua',
      gold: 'Emas',
      silver: 'Perak',
      diamond: 'Berlian',
      duration: 'Durasi',
      estProfit: 'Est. Profit',
      quota: 'Kuota',
      quotaFilled: 'Kuota Terisi',
      remaining: 'Tersisa',
      buyNow: 'Beli Sekarang',
      viewDetail: 'Lihat Detail',
      noProducts: 'Belum Ada Produk',
      noCategory: 'Tidak ada produk dalam kategori',
      selectProduct: 'Pilih paket yang sesuai dengan tujuan investasi Anda',
      perDay: '/ hari',
      days: 'Hari',
    },
    paket: {
      title: 'Paket',
      investmentPackages: 'Paket Investasi',
      dailyProfit: 'Profit Harian',
      contract: 'Kontrak',
      contractDays: 'Hari',
      capitalReturn: 'Modal Kembali',
      investNow: 'Invest Sekarang',
      confirmInvest: 'Invest Sekarang',
      investSuccess: 'Investasi Berhasil!',
      totalProfit: 'Total Profit',
      bonusStructure: 'Struktur Bonus',
      sponsorBonus: 'Bonus Sponsor',
      levelBonus: 'Bonus Level',
      rewardBonus: 'Bonus Reward',
      solarNetwork: 'Jaringan Matahari',
      selectPackage: 'Pilih paket investasi yang sesuai dengan kebutuhan Anda',
      confirmInvestTitle: 'Konfirmasi Investasi',
      balanceDeduct: 'Saldo akan dipotong dari saldo utama Anda',
      insufficientBalance: 'Saldo tidak mencukupi, Anda akan diarahkan ke deposit',
      packageLabel: 'Paket',
      modal: 'Modal',
      contractLabel: 'Kontrak',
      yourBalance: 'Saldo Anda',
      remainingBalance: 'Sisa Saldo',
      cancel: 'Batal',
      depositInvest: 'Deposit & Invest',
      investSuccessTitle: 'Investasi Berhasil!',
      investSuccessDesc: 'berhasil diaktifkan',
      viewMyAssets: 'Lihat Aset Saya',
      noPackages: 'Belum ada paket investasi tersedia',
      totalProfitDays: 'Total profit {days} hari',
      fromReferral: 'Dari deposit referral',
      basedOnGroupOmzet: 'Berdasarkan omzet grup',
      basedOnGroupOmzet2: 'Berdasarkan omzet grup',
      networkBonus: 'Sistem bonus 5 level dari jaringan referral Anda',
    },
    assets: {
      title: 'Aset',
      myAssets: 'Aset Saya',
      investNew: 'Invest Baru',
      activeAsset: 'Aset Aktif',
      totalCapital: 'Total Modal',
      profitPerDay: 'Profit/Hari',
      totalProfit: 'Total Profit',
      modal: 'Modal',
      contractProgress: 'Progress Kontrak',
      daysRemaining: 'hari tersisa',
      estimatedReturn: 'Estimasi Total Return',
      lastProfit: 'Profit terakhir',
      statusActive: 'Aktif',
      statusCompleted: 'Selesai',
      statusStopped: 'Dihentikan',
      statusCancelled: 'Dibatalkan',
      noAssets: 'Belum Ada Aset',
      investmentPackage: 'Paket Investasi',
      product: 'Produk',
      contract: 'Kontrak',
      profitRate: 'Profit Rate',
      endDate: 'Selesai',
      daysLeft: 'hari tersisa',
      all: 'Semua',
      investment: 'Investasi',
      products: 'Produk',
      viewPackages: 'Lihat Paket Investasi',
      startInvesting: 'Mulai investasi untuk menambah aset Anda',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
    },
    deposit: {
      title: 'Deposit',
      topUpBalance: 'Top up saldo akun Anda',
      paymentMethod: 'Metode Pembayaran',
      bankTransfer: 'Bank Transfer',
      eWallet: 'E-Wallet',
      qris: 'QRIS',
      crypto: 'USDT (TRC20)',
      usdt: 'USDT (TRC20)',
      amount: 'Jumlah Pembayaran',
      minDeposit: 'Minimal deposit Rp100.000',
      uploadProof: 'Bukti Transfer (Opsional)',
      proofOptional: 'Bukti Transfer (Opsional)',
      submitDeposit: 'Deposit',
      depositHistory: 'Riwayat Deposit',
      accountNo: 'Nomor Rekening',
      holderName: 'Atas Nama',
      scanQR: 'Scan QR',
      balanceSufficient: 'Saldo Mencukupi!',
      payFromBalance: 'Bayar Langsung dari Saldo',
      productPayment: 'Pembayaran Produk',
      investmentPayment: 'Pembayaran Investasi',
      back: 'Kembali',
      totalPayment: 'Total Pembayaran',
      sufficientBalance: 'Saldo Mencukupi!',
      sufficientBalanceDesc: 'Saldo utama Anda cukup untuk',
      paymentAmount: 'Jumlah Pembayaran',
      uploadTransfer: 'Upload Bukti Transfer',
      maxFileSize: 'PNG, JPG maks. 5MB',
      depositSuccess: 'Deposit berhasil diajukan. Menunggu konfirmasi admin.',
      depositProductSuccess: 'Deposit berhasil diajukan. Setelah disetujui, saldo bisa langsung digunakan untuk membeli produk.',
      depositInvestSuccess: 'Deposit berhasil diajukan. Setelah disetujui, saldo bisa langsung digunakan untuk investasi.',
      depositPending: 'Deposit berhasil diajukan. Menunggu konfirmasi admin.',
      minDepositAmount: 'Minimal deposit Rp100.000',
      selectPayment: 'Pilih metode pembayaran terlebih dahulu',
      uploadFailed: 'Gagal mengupload bukti transfer',
      noPaymentMethods: 'Metode pembayaran belum tersedia',
      noDepositHistory: 'Belum ada riwayat deposit',
      uploadProofLabel: 'Bukti Transfer (Opsional)',
      bankAccountNo: 'Nomor Rekening',
      eWalletAccount: 'Nomor Akun',
      atName: 'Atas Nama',
      scanQRDesc: 'Scan kode QR di atas menggunakan aplikasi e-wallet atau mobile banking Anda',
      pay: 'Bayar',
      deposit: 'Deposit',
      quantity: 'Jumlah',
      contractDays: 'Kontrak',
      buyProduct: 'membeli produk',
      invest: 'berinvestasi',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
    },
    withdraw: {
      title: 'Withdraw',
      withdrawFunds: 'Tarik saldo dari akun Anda',
      bankAccount: 'Rekening Tujuan',
      addBank: 'Tambah Rekening',
      noBankAccount: 'Belum Ada Rekening',
      fee: 'Biaya Admin',
      netAmount: 'Diterima',
      minWithdraw: 'Minimal Withdraw',
      outsideHours: 'Di Luar Jam Operasional',
      workingHours: 'Withdraw hanya tersedia Senin - Jumat, jam 08:00 - 17:00',
      withdrawHistory: 'Riwayat Withdraw',
      selectBank: 'Pilih rekening bank',
      withdrawAmount: 'Jumlah Withdraw',
      profitBalance: 'Saldo Profit',
      amount: 'Jumlah',
      adminFee: 'Biaya Admin',
      received: 'Diterima',
      noBankYet: 'Belum Ada Rekening',
      addBankFirst: 'Tambahkan rekening bank terlebih dahulu untuk melakukan withdrawal',
      addBankBtn: 'Tambah Rekening',
      selectBankAccount: 'Pilih rekening bank',
      minWithFee: 'Minimal',
      insufficientProfit: 'Saldo profit tidak mencukupi',
      withdrawSuccess: 'Withdraw berhasil diajukan',
      noWithdrawHistory: 'Belum ada riwayat withdraw',
      weekdaysOnly: 'Withdraw hanya tersedia Senin - Jumat',
      hoursOnly: 'Withdraw hanya tersedia jam 08:00 - 17:00',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
    },
    history: {
      title: 'Riwayat',
      transactionHistory: 'Riwayat Transaksi',
      all: 'Semua',
      deposit: 'Deposit',
      withdrawal: 'Withdraw',
      purchase: 'Produk',
      investment: 'Investasi',
      bonus: 'Bonus',
      profit: 'Profit',
      noTransactions: 'Belum ada transaksi',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
      product: 'Produk',
      wd: 'WD',
      allActivity: 'Semua riwayat aktivitas keuangan Anda',
      success: 'Berhasil',
      completed: 'Selesai',
      pending: 'Pending',
      failed: 'Gagal',
      cancelled: 'Dibatalkan',
      stopped: 'Dihentikan',
      buyProduct: 'Beli Produk',
    },
    referral: {
      title: 'Referral',
      inviteFriends: 'Ajak teman dan dapatkan bonus',
      yourCode: 'Kode Referral Anda',
      yourLink: 'Link Referral Anda',
      copyLink: 'Salin Link',
      shareVia: 'Bagikan',
      totalReferrals: 'Total Referral',
      bonusEarned: 'Bonus Earned',
      teamList: 'Tim Referral',
      level: 'Level',
      noTeam: 'Belum ada tim referral',
      shareCode: 'Bagikan kode Anda untuk mulai mendapatkan bonus',
      copied: 'Link referral disalin!',
      copyFailed: 'Gagal menyalin link',
      directInvite: 'Undangan langsung',
      level1Invite: 'Undangan dari Level 1',
      level2Invite: 'Undangan dari Level 2',
      level3Invite: 'Undangan dari Level 3',
      level4Invite: 'Undangan dari Level 4',
      referralLevel: 'Level Bonus Referral',
      bonusReferral: 'Bonus Referral',
      shareViaWhatsApp: 'WhatsApp',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
    },
    network: {
      title: 'Jaringan',
      solarNetwork: 'Jaringan Matahari',
      groupOmzet: 'Total Group Omzet',
      directReferrals: 'Referral Langsung',
      totalNetwork: 'Total Network',
      levelDetail: 'Detail Per Level',
      bonusSummary: 'Ringkasan Bonus',
      totalSponsorBonus: 'Total Bonus Sponsor',
      totalLevelBonus: 'Total Bonus Level',
      totalRewardBonus: 'Total Bonus Reward',
      milestone: 'Reward Milestone',
      referralList: 'Daftar Referral',
      networkVisualization: 'Visualisasi Jaringan',
      atCenter: 'Anda berada di pusat matahari',
      totalMembers: 'total anggota jaringan',
      detailPerLevel: 'Detail Per Level',
      infoOmzetBonus: 'Informasi omzet dan bonus di setiap level jaringan',
      bonusSummaryDesc: 'Total bonus yang telah Anda terima dari berbagai sumber',
      fromInvestmentReferral: 'Dari investasi referral',
      basedOnOmzet: 'Berdasarkan omzet grup',
      milestoneAchievement: 'Pencapaian milestone',
      milestoneDesc: 'Capai target omzet grup untuk mendapatkan bonus reward',
      achieveTarget: 'Capai target omzet grup untuk mendapatkan bonus reward',
      noMilestone: 'Belum ada data milestone',
      clickToView: 'Klik level untuk melihat daftar anggota',
      noMembers: 'Belum ada anggota di jaringan Anda',
      inviteFriendsNow: 'Ajak Teman Sekarang',
      members: 'anggota',
      omzetGroup: 'Omzet Grup',
      sponsorBonusRate: 'Bonus Sponsor',
      levelBonusRate: 'Bonus Level',
      achieved: 'Tercapai!',
      bonusReceived: 'Bonus diterima',
      referral: 'referral',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
      copyCode: 'Salin kode',
      codeCopied: 'Kode Referral Disalin!',
      copyFailed: 'Gagal Menyalin',
      networkUnavailable: 'Data jaringan tidak tersedia',
      omzet: 'Omzet',
    },
    bank: {
      title: 'Rekening Bank',
      addBank: 'Tambah Rekening',
      editBank: 'Edit Rekening',
      bankName: 'Nama Bank',
      accountNo: 'Nomor Rekening',
      holderName: 'Nama Pemilik',
      primary: 'Utama',
      noBanks: 'Belum Ada Rekening',
      bankExample: 'Contoh: BCA, Mandiri, BNI',
      enterAccountNo: 'Masukkan nomor rekening',
      namePerBook: 'Nama sesuai buku rekening',
      saveBank: 'Simpan',
      addBtn: 'Tambah',
      deleteBank: 'Hapus Rekening?',
      deleteConfirm: 'akan dihapus secara permanen.',
      deleted: 'Rekening dihapus',
      updated: 'Rekening diperbarui',
      added: 'Rekening ditambahkan',
      allFieldsRequired: 'Semua field harus diisi',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
    },
    settings: {
      title: 'Pengaturan',
      changeName: 'Ubah Nama',
      changeWhatsapp: 'Ubah WhatsApp',
      changePassword: 'Ubah Password',
      saveName: 'Simpan Nama',
      saveWhatsapp: 'Simpan',
      changePasswordBtn: 'Ubah Password',
      logoutAccount: 'Keluar dari Akun',
      profileInfo: 'Kelola akun dan profil Anda',
      whatsapp: 'WhatsApp',
      mainBalance: 'Saldo Utama',
      totalDeposit: 'Total Deposit',
      totalProfit: 'Total Profit',
      nameRequired: 'Nama tidak boleh kosong',
      nameUpdated: 'Nama berhasil diperbarui',
      whatsappRequired: 'Nomor WhatsApp tidak boleh kosong',
      whatsappUpdated: 'Nomor WhatsApp berhasil diperbarui',
      avatarUpdated: 'Avatar berhasil diperbarui',
      avatarUploadFailed: 'Gagal mengupload avatar',
      oldPassword: 'Password Lama',
      newPassword: 'Password Baru',
      confirmPassword: 'Konfirmasi Password Baru',
      passwordMin6: 'Password baru minimal 6 karakter',
      passwordMismatch: 'Password tidak cocok',
      passwordUpdated: 'Password berhasil diperbarui',
      bankAccount: 'Rekening Bank',
      referral: 'Referral',
      notSet: 'Belum diatur',
      nameEmpty: 'Nama tidak boleh kosong',
      loadFailed: 'Terjadi kesalahan',
    },
    ai: {
      assistant: 'NEXVO AI Assistant',
      online: 'Online • Siap membantu',
      typeMessage: 'Ketik pesan...',
      greeting: 'Halo! 👋 Saya asisten AI NEXVO. Ada yang bisa saya bantu tentang platform kami?',
      error: 'Maaf, saya sedang mengalami gangguan. Silakan coba lagi nanti.',
      connectionError: 'Maaf, terjadi kesalahan koneksi. Silakan coba lagi.',
    },
    nav: {
      home: 'Beranda',
      dashboard: 'Dashboard',
      products: 'Produk',
      paket: 'Paket',
      assets: 'Aset',
      deposit: 'Deposit',
      withdraw: 'Withdraw',
      history: 'Riwayat',
      referral: 'Referral',
      network: 'Jaringan',
      bank: 'Bank',
      settings: 'Pengaturan',
      download: 'Unduh',
      wallet: 'Wallet',
      profile: 'Profil',
      logout: 'Keluar',
      salaryBonus: 'Gaji',
      matchingBonus: 'Matching',
    },
    landing: {
      welcome: 'Selamat Datang di NEXVO',
      subtitle: 'Platform Manajemen Aset Digital #1',
      aboutTitle: 'Tentang NEXVO',
      aboutSubtitle: 'Platform Investasi Digital',
      howItWorks: 'Cara Kerja',
      easySteps: '5 Langkah Mudah',
      statistics: 'Statistik',
      liveActivity: 'Aktivitas Live',
      testimonials: 'Testimoni',
      startNow: 'Mulai Sekarang',
      viewProducts: 'Lihat Produk',
      security: 'Keamanan Tingkat Tinggi',
      dailyProfit: 'Profit Harian Terukur',
      fastTransaction: 'Transaksi Cepat & Mudah',
      globalAccess: 'Akses Global 24/7',
      trusted: 'Terpercaya & Transparan',
      cuttingEdge: 'Teknologi Terdepan',
      registerStep: 'Daftar Akun',
      verifyStep: 'Verifikasi OTP',
      depositStep: 'Deposit Saldo',
      selectProduct: 'Pilih Produk',
      monitorProfit: 'Pantau Profit',
      totalMembers: 'Total Member',
      totalTransactions: 'Total Transaksi',
      uptime: 'Uptime',
      satisfaction: 'Kepuasan',
      aboutNexvo: 'Tentang NEXVO',
      digitalPlatform: 'Platform Investasi Digital',
      trustedInIndonesia: 'Terpercaya di Indonesia',
      startInvestNow: 'Mulai Investasi Sekarang',
      viewAllProducts: 'Lihat Semua Produk',
      noProductsAvailable: 'Belum ada produk tersedia',
      recentTransactions: 'Transaksi Terkini',
      monitorRealTime: 'Pantau aktivitas terbaru dari seluruh pengguna NEXVO secara real-time',
      noRecentActivity: 'Belum ada aktivitas terbaru',
      whatTheySay: 'Apa Kata Mereka',
      realTestimonials: 'Testimoni nyata dari pengguna NEXVO yang telah merasakan manfaatnya',
      featuredProducts: 'Produk Unggulan',
      choosePackage: 'Pilih Paket Investasi',
      choosePackageDesc: 'Pilih paket yang sesuai dengan kemampuan dan tujuan investasi Anda',
      minutesToStart: 'Mulai perjalanan investasi digital Anda dalam hitungan menit',
      serverUptime: 'Uptime Server',
      onlineSupport: 'Support Online',
      sslEncryption: 'Enkripsi SSL',
      verificationProcess: 'Proses Verifikasi',
      quotaFilled: 'Kuota Terisi',
      remaining: 'Tersisa',
      days: 'Hari',
      estProfit: 'Est. profit',
      viewDetail: 'Lihat Detail',
      duration: 'Durasi',
    },
    admin: {
      mainGroup: 'Utama',
      managementGroup: 'Manajemen',
      transactionGroup: 'Transaksi',
      systemGroup: 'Sistem',
      contentGroup: 'Konten',
      securityGroup: 'Keamanan',
      otherGroup: 'Lainnya',
      systemOnline: 'System Online',
      adminPanel: 'Panel Admin NEXVO',
      logout: 'Keluar',
    },
    otp: {
      title: 'Verifikasi OTP',
      subtitle: 'Masukkan kode OTP yang dikirim ke WhatsApp/Email Anda',
      verifyBtn: 'Verifikasi',
      resendOtp: 'Kirim Ulang OTP',
      sentTo: 'Kode dikirim ke',
    },
    salary: {
      title: 'Gaji Mingguan',
      subtitle: 'Dapatkan gaji mingguan dengan memenuhi syarat',
      eligibility: 'Syarat Kelayakan',
      eligible: 'Memenuhi Syarat',
      notEligible: 'Belum Memenuhi',
      directRefs: 'Referral Langsung',
      groupOmzet: 'Omzet Grup',
      required: 'Dibutuhkan',
      current: 'Saat ini',
      salaryAmount: 'Jumlah Gaji',
      perWeek: '/minggu',
      claimSalary: 'Klaim Gaji Mingguan',
      claimSuccess: 'Gaji mingguan berhasil diklaim!',
      alreadyClaimed: 'Sudah diklaim minggu ini',
      notEligibleMsg: 'Anda belum memenuhi syarat untuk mendapatkan gaji mingguan',
      salaryHistory: 'Riwayat Gaji',
      weekNumber: 'Minggu',
      year: 'Tahun',
      amount: 'Jumlah',
      status: 'Status',
      paid: 'Dibayar',
      noHistory: 'Belum ada riwayat gaji',
      totalEarned: 'Total Gaji Diterima',
      lastClaimed: 'Terakhir Diklaim',
      neverClaimed: 'Belum pernah diklaim',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
      claiming: 'Mengklaim...',
    },
    matching: {
      title: 'Bonus Matching',
      subtitle: 'Bonus matching dari jaringan biner Anda',
      leftLeg: 'Kaki Kiri',
      rightLeg: 'Kaki Kanan',
      leftOmzet: 'Omzet Kiri',
      rightOmzet: 'Omzet Kanan',
      members: 'anggota',
      weakerLeg: 'Kaki Lemah',
      matchedOmzet: 'Omzet Tercocokkan',
      potentialBonus: 'Bonus Potensial',
      levelRates: 'Tarif Per Level',
      level: 'Level',
      rate: 'Tarif',
      bonus: 'Bonus',
      claimMatching: 'Klaim Bonus Matching',
      claimSuccess: 'Bonus matching berhasil diklaim!',
      noBonus: 'Tidak ada bonus matching yang bisa diklaim saat ini',
      matchingHistory: 'Riwayat Matching',
      noHistory: 'Belum ada riwayat matching',
      totalEarned: 'Total Matching Diterima',
      loadFailed: 'Gagal Memuat Data',
      tryAgain: 'Coba Lagi',
      claiming: 'Mengklaim...',
      binaryTree: 'Pohon Biner',
    },
  },
  en: {
    common: {
      loading: 'Loading...',
      error: 'An error occurred',
      success: 'Success',
      retry: 'Try Again',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      search: 'Search',
      noData: 'No data',
      confirm: 'Confirm',
      back: 'Back',
      next: 'Next',
      submit: 'Submit',
      close: 'Close',
      copy: 'Copy',
      copied: 'Copied',
      share: 'Share',
      download: 'Download',
      upload: 'Upload',
      viewAll: 'View All',
      processing: 'Processing...',
      allFieldsRequired: 'All fields are required',
      networkError: 'Network error occurred',
      operationFailed: 'Operation failed',
    },
    auth: {
      login: 'Login',
      register: 'Register',
      logout: 'Logout',
      whatsapp: 'WhatsApp',
      email: 'Email',
      password: 'Password',
      oldPassword: 'Old Password',
      newPassword: 'New Password',
      confirmPassword: 'Confirm Password',
      forgotPassword: 'Forgot Password',
      noAccount: "Don't have an account?",
      hasAccount: 'Already have an account?',
      loginSuccess: 'Welcome back!',
      registerSuccess: 'Account created! Welcome to NEXVO.',
      otpVerification: 'OTP Verification',
      enterOtp: 'Enter OTP code',
      resendOtp: 'Resend OTP',
      referralCode: 'Referral Code',
      referralCodeOptional: 'Enter referral code (optional)',
      loginSubtitle: 'Sign in to access the NEXVO platform',
      registerSubtitle: 'Create a new account on NEXVO platform',
      whatsappOrEmail: 'WhatsApp / Email',
      enterWhatsappOrEmail: 'WhatsApp number or Email',
      enterPassword: 'Enter password',
      minChars: 'Minimum 6 characters',
      passwordMismatch: 'Passwords do not match',
      passwordNotMatch: 'Password confirmation does not match',
      registerNow: 'Register Now',
      signIn: 'Sign In',
      adminPanel: 'Admin Panel',
      strengthWeak: 'Weak',
      strengthMedium: 'Medium',
      strengthStrong: 'Strong',
      passwordStrength: 'Strength',
      haveCode: 'Have a code?',
      hide: 'Hide',
      registering: 'Registering...',
      whatsappNumber: 'WhatsApp Number',
      emailAddress: 'Email Address',
      validWhatsApp: 'Enter a valid WhatsApp number',
      validEmail: 'Enter a valid email address',
    },
    dashboard: {
      title: 'Dashboard',
      mainBalance: 'Main Balance',
      profitBalance: 'Profit Balance',
      totalDeposit: 'Total Deposit',
      totalWithdraw: 'Total Withdraw',
      totalProfit: 'Total Profit',
      level: 'Level',
      activeAssets: 'Active Assets',
      recentActivity: 'Recent Activity',
      memberSince: 'Member since',
      quickNav: 'Quick Navigation',
      noActivity: 'No activity yet',
      depositBtn: 'Deposit',
      withdrawBtn: 'Withdraw',
      buyProduct: 'Buy Product',
      investment: 'Investment',
      bonus: 'Bonus',
      profit: 'Profit',
      success: 'Success',
      completed: 'Completed',
      pending: 'Pending',
      failed: 'Failed',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
      active: 'Active',
      perDay: '/day',
      viewAll: 'View All',
    },
    products: {
      title: 'Products',
      investmentProducts: 'Investment Products',
      filter: 'Filter',
      all: 'All',
      gold: 'Gold',
      silver: 'Silver',
      diamond: 'Diamond',
      duration: 'Duration',
      estProfit: 'Est. Profit',
      quota: 'Quota',
      quotaFilled: 'Quota Filled',
      remaining: 'Remaining',
      buyNow: 'Buy Now',
      viewDetail: 'View Detail',
      noProducts: 'No Products Available',
      noCategory: 'No products in category',
      selectProduct: 'Choose a package that suits your investment goals',
      perDay: ' / day',
      days: 'Days',
    },
    paket: {
      title: 'Packages',
      investmentPackages: 'Investment Packages',
      dailyProfit: 'Daily Profit',
      contract: 'Contract',
      contractDays: 'Days',
      capitalReturn: 'Capital Return',
      investNow: 'Invest Now',
      confirmInvest: 'Invest Now',
      investSuccess: 'Investment Successful!',
      totalProfit: 'Total Profit',
      bonusStructure: 'Bonus Structure',
      sponsorBonus: 'Sponsor Bonus',
      levelBonus: 'Level Bonus',
      rewardBonus: 'Reward Bonus',
      solarNetwork: 'Solar Network',
      selectPackage: 'Choose an investment package that suits your needs',
      confirmInvestTitle: 'Confirm Investment',
      balanceDeduct: 'Balance will be deducted from your main balance',
      insufficientBalance: 'Insufficient balance, you will be redirected to deposit',
      packageLabel: 'Package',
      modal: 'Capital',
      contractLabel: 'Contract',
      yourBalance: 'Your Balance',
      remainingBalance: 'Remaining Balance',
      cancel: 'Cancel',
      depositInvest: 'Deposit & Invest',
      investSuccessTitle: 'Investment Successful!',
      investSuccessDesc: 'successfully activated',
      viewMyAssets: 'View My Assets',
      noPackages: 'No investment packages available yet',
      totalProfitDays: 'Total profit {days} days',
      fromReferral: 'From referral deposits',
      basedOnGroupOmzet: 'Based on group omzet',
      basedOnGroupOmzet2: 'Based on group omzet',
      networkBonus: '5-level bonus system from your referral network',
    },
    assets: {
      title: 'Assets',
      myAssets: 'My Assets',
      investNew: 'New Investment',
      activeAsset: 'Active Assets',
      totalCapital: 'Total Capital',
      profitPerDay: 'Profit/Day',
      totalProfit: 'Total Profit',
      modal: 'Capital',
      contractProgress: 'Contract Progress',
      daysRemaining: 'days remaining',
      estimatedReturn: 'Estimated Total Return',
      lastProfit: 'Last profit',
      statusActive: 'Active',
      statusCompleted: 'Completed',
      statusStopped: 'Stopped',
      statusCancelled: 'Cancelled',
      noAssets: 'No Assets Yet',
      investmentPackage: 'Investment Package',
      product: 'Product',
      contract: 'Contract',
      profitRate: 'Profit Rate',
      endDate: 'End Date',
      daysLeft: 'days left',
      all: 'All',
      investment: 'Investment',
      products: 'Products',
      viewPackages: 'View Investment Packages',
      startInvesting: 'Start investing to add to your assets',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
    },
    deposit: {
      title: 'Deposit',
      topUpBalance: 'Top up your account balance',
      paymentMethod: 'Payment Method',
      bankTransfer: 'Bank Transfer',
      eWallet: 'E-Wallet',
      qris: 'QRIS',
      crypto: 'USDT (TRC20)',
      usdt: 'USDT (TRC20)',
      amount: 'Payment Amount',
      minDeposit: 'Minimum deposit Rp100,000',
      uploadProof: 'Transfer Proof (Optional)',
      proofOptional: 'Transfer Proof (Optional)',
      submitDeposit: 'Deposit',
      depositHistory: 'Deposit History',
      accountNo: 'Account Number',
      holderName: 'Account Holder',
      scanQR: 'Scan QR',
      balanceSufficient: 'Balance Sufficient!',
      payFromBalance: 'Pay Directly from Balance',
      productPayment: 'Product Payment',
      investmentPayment: 'Investment Payment',
      back: 'Back',
      totalPayment: 'Total Payment',
      sufficientBalance: 'Balance Sufficient!',
      sufficientBalanceDesc: 'Your main balance is sufficient for',
      paymentAmount: 'Payment Amount',
      uploadTransfer: 'Upload Transfer Proof',
      maxFileSize: 'PNG, JPG max. 5MB',
      depositSuccess: 'Deposit submitted successfully. Awaiting admin confirmation.',
      depositProductSuccess: 'Deposit submitted. Once approved, balance can be used to purchase products.',
      depositInvestSuccess: 'Deposit submitted. Once approved, balance can be used for investment.',
      depositPending: 'Deposit submitted. Awaiting admin confirmation.',
      minDepositAmount: 'Minimum deposit Rp100,000',
      selectPayment: 'Please select a payment method first',
      uploadFailed: 'Failed to upload transfer proof',
      noPaymentMethods: 'No payment methods available',
      noDepositHistory: 'No deposit history yet',
      uploadProofLabel: 'Transfer Proof (Optional)',
      bankAccountNo: 'Account Number',
      eWalletAccount: 'Account Number',
      atName: 'Account Holder',
      scanQRDesc: 'Scan the QR code above using your e-wallet or mobile banking app',
      pay: 'Pay',
      deposit: 'Deposit',
      quantity: 'Qty',
      contractDays: 'Contract',
      buyProduct: 'purchase this product',
      invest: 'invest',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
    },
    withdraw: {
      title: 'Withdraw',
      withdrawFunds: 'Withdraw funds from your account',
      bankAccount: 'Destination Account',
      addBank: 'Add Account',
      noBankAccount: 'No Bank Account',
      fee: 'Admin Fee',
      netAmount: 'Received',
      minWithdraw: 'Minimum Withdraw',
      outsideHours: 'Outside Operating Hours',
      workingHours: 'Withdrawal is only available Monday - Friday, 08:00 - 17:00',
      withdrawHistory: 'Withdrawal History',
      selectBank: 'Select bank account',
      withdrawAmount: 'Withdrawal Amount',
      profitBalance: 'Profit Balance',
      amount: 'Amount',
      adminFee: 'Admin Fee',
      received: 'Received',
      noBankYet: 'No Bank Account Yet',
      addBankFirst: 'Add a bank account first to make a withdrawal',
      addBankBtn: 'Add Account',
      selectBankAccount: 'Select bank account',
      minWithFee: 'Minimum',
      insufficientProfit: 'Insufficient profit balance',
      withdrawSuccess: 'Withdrawal submitted successfully',
      noWithdrawHistory: 'No withdrawal history yet',
      weekdaysOnly: 'Withdrawal only available Monday - Friday',
      hoursOnly: 'Withdrawal only available 08:00 - 17:00',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
    },
    history: {
      title: 'History',
      transactionHistory: 'Transaction History',
      all: 'All',
      deposit: 'Deposit',
      withdrawal: 'Withdraw',
      purchase: 'Product',
      investment: 'Investment',
      bonus: 'Bonus',
      profit: 'Profit',
      noTransactions: 'No transactions yet',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
      product: 'Product',
      wd: 'WD',
      allActivity: 'All your financial activity history',
      success: 'Success',
      completed: 'Completed',
      pending: 'Pending',
      failed: 'Failed',
      cancelled: 'Cancelled',
      stopped: 'Stopped',
      buyProduct: 'Buy Product',
    },
    referral: {
      title: 'Referral',
      inviteFriends: 'Invite friends and earn bonuses',
      yourCode: 'Your Referral Code',
      yourLink: 'Your Referral Link',
      copyLink: 'Copy Link',
      shareVia: 'Share',
      totalReferrals: 'Total Referrals',
      bonusEarned: 'Bonus Earned',
      teamList: 'Referral Team',
      level: 'Level',
      noTeam: 'No referral team yet',
      shareCode: 'Share your code to start earning bonuses',
      copied: 'Referral link copied!',
      copyFailed: 'Failed to copy link',
      directInvite: 'Direct invite',
      level1Invite: 'Invite from Level 1',
      level2Invite: 'Invite from Level 2',
      level3Invite: 'Invite from Level 3',
      level4Invite: 'Invite from Level 4',
      referralLevel: 'Referral Bonus Levels',
      bonusReferral: 'Referral Bonus',
      shareViaWhatsApp: 'WhatsApp',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
    },
    network: {
      title: 'Network',
      solarNetwork: 'Solar Network',
      groupOmzet: 'Total Group Omzet',
      directReferrals: 'Direct Referrals',
      totalNetwork: 'Total Network',
      levelDetail: 'Detail Per Level',
      bonusSummary: 'Bonus Summary',
      totalSponsorBonus: 'Total Sponsor Bonus',
      totalLevelBonus: 'Total Level Bonus',
      totalRewardBonus: 'Total Reward Bonus',
      milestone: 'Reward Milestone',
      referralList: 'Referral List',
      networkVisualization: 'Network Visualization',
      atCenter: 'You are at the center of the sun',
      totalMembers: 'total network members',
      detailPerLevel: 'Detail Per Level',
      infoOmzetBonus: 'Omzet and bonus info at each network level',
      bonusSummaryDesc: 'Total bonuses you have received from various sources',
      fromInvestmentReferral: 'From referral investments',
      basedOnOmzet: 'Based on group omzet',
      milestoneAchievement: 'Milestone achievement',
      milestoneDesc: 'Achieve group omzet targets to earn reward bonuses',
      achieveTarget: 'Achieve group omzet targets to earn reward bonuses',
      noMilestone: 'No milestone data yet',
      clickToView: 'Click level to view member list',
      noMembers: 'No members in your network yet',
      inviteFriendsNow: 'Invite Friends Now',
      members: 'members',
      omzetGroup: 'Group Omzet',
      sponsorBonusRate: 'Sponsor Bonus',
      levelBonusRate: 'Level Bonus',
      achieved: 'Achieved!',
      bonusReceived: 'Bonus received',
      referral: 'referral',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
      copyCode: 'Copy code',
      codeCopied: 'Referral Code Copied!',
      copyFailed: 'Failed to Copy',
      networkUnavailable: 'Network data unavailable',
      omzet: 'Omzet',
    },
    bank: {
      title: 'Bank Accounts',
      addBank: 'Add Account',
      editBank: 'Edit Account',
      bankName: 'Bank Name',
      accountNo: 'Account Number',
      holderName: 'Account Holder',
      primary: 'Primary',
      noBanks: 'No Bank Accounts',
      bankExample: 'e.g. BCA, Mandiri, BNI',
      enterAccountNo: 'Enter account number',
      namePerBook: 'Name as per bank book',
      saveBank: 'Save',
      addBtn: 'Add',
      deleteBank: 'Delete Account?',
      deleteConfirm: 'will be permanently deleted.',
      deleted: 'Account deleted',
      updated: 'Account updated',
      added: 'Account added',
      allFieldsRequired: 'All fields are required',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
    },
    settings: {
      title: 'Settings',
      changeName: 'Change Name',
      changeWhatsapp: 'Change WhatsApp',
      changePassword: 'Change Password',
      saveName: 'Save Name',
      saveWhatsapp: 'Save',
      changePasswordBtn: 'Change Password',
      logoutAccount: 'Logout',
      profileInfo: 'Manage your account and profile',
      whatsapp: 'WhatsApp',
      mainBalance: 'Main Balance',
      totalDeposit: 'Total Deposit',
      totalProfit: 'Total Profit',
      nameRequired: 'Name cannot be empty',
      nameUpdated: 'Name updated successfully',
      whatsappRequired: 'WhatsApp number cannot be empty',
      whatsappUpdated: 'WhatsApp number updated successfully',
      avatarUpdated: 'Avatar updated successfully',
      avatarUploadFailed: 'Failed to upload avatar',
      oldPassword: 'Old Password',
      newPassword: 'New Password',
      confirmPassword: 'Confirm New Password',
      passwordMin6: 'New password must be at least 6 characters',
      passwordMismatch: 'Passwords do not match',
      passwordUpdated: 'Password updated successfully',
      bankAccount: 'Bank Account',
      referral: 'Referral',
      notSet: 'Not set',
      nameEmpty: 'Name cannot be empty',
      loadFailed: 'An error occurred',
    },
    ai: {
      assistant: 'NEXVO AI Assistant',
      online: 'Online • Ready to help',
      typeMessage: 'Type a message...',
      greeting: 'Hello! 👋 I\'m the NEXVO AI assistant. How can I help you with our platform?',
      error: 'Sorry, I\'m experiencing some issues. Please try again later.',
      connectionError: 'Sorry, a connection error occurred. Please try again.',
    },
    nav: {
      home: 'Home',
      dashboard: 'Dashboard',
      products: 'Products',
      paket: 'Packages',
      assets: 'Assets',
      deposit: 'Deposit',
      withdraw: 'Withdraw',
      history: 'History',
      referral: 'Referral',
      network: 'Network',
      bank: 'Bank',
      settings: 'Settings',
      download: 'Download',
      wallet: 'Wallet',
      profile: 'Profile',
      logout: 'Logout',
      salaryBonus: 'Salary',
      matchingBonus: 'Matching',
    },
    landing: {
      welcome: 'Welcome to NEXVO',
      subtitle: '#1 Digital Asset Management Platform',
      aboutTitle: 'About NEXVO',
      aboutSubtitle: 'Digital Investment Platform',
      howItWorks: 'How It Works',
      easySteps: '5 Easy Steps',
      statistics: 'Statistics',
      liveActivity: 'Live Activity',
      testimonials: 'Testimonials',
      startNow: 'Start Now',
      viewProducts: 'View Products',
      security: 'Enterprise-Grade Security',
      dailyProfit: 'Measurable Daily Profit',
      fastTransaction: 'Fast & Easy Transactions',
      globalAccess: '24/7 Global Access',
      trusted: 'Trusted & Transparent',
      cuttingEdge: 'Cutting-Edge Technology',
      registerStep: 'Register Account',
      verifyStep: 'OTP Verification',
      depositStep: 'Deposit Funds',
      selectProduct: 'Select Product',
      monitorProfit: 'Monitor Profit',
      totalMembers: 'Total Members',
      totalTransactions: 'Total Transactions',
      uptime: 'Uptime',
      satisfaction: 'Satisfaction',
      aboutNexvo: 'About NEXVO',
      digitalPlatform: 'Digital Investment Platform',
      trustedInIndonesia: 'Trusted in Indonesia',
      startInvestNow: 'Start Investing Now',
      viewAllProducts: 'View All Products',
      noProductsAvailable: 'No products available yet',
      recentTransactions: 'Recent Transactions',
      monitorRealTime: 'Monitor the latest activity from all NEXVO users in real-time',
      noRecentActivity: 'No recent activity',
      whatTheySay: 'What They Say',
      realTestimonials: 'Real testimonials from NEXVO users who have experienced the benefits',
      featuredProducts: 'Featured Products',
      choosePackage: 'Choose Investment Package',
      choosePackageDesc: 'Choose a package that suits your capabilities and investment goals',
      minutesToStart: 'Start your digital investment journey in minutes',
      serverUptime: 'Server Uptime',
      onlineSupport: 'Online Support',
      sslEncryption: 'SSL Encryption',
      verificationProcess: 'Verification Process',
      quotaFilled: 'Quota Filled',
      remaining: 'Remaining',
      days: 'Days',
      estProfit: 'Est. profit',
      viewDetail: 'View Detail',
      duration: 'Duration',
    },
    admin: {
      mainGroup: 'Main',
      managementGroup: 'Management',
      transactionGroup: 'Transactions',
      systemGroup: 'System',
      contentGroup: 'Content',
      securityGroup: 'Security',
      otherGroup: 'Other',
      systemOnline: 'System Online',
      adminPanel: 'NEXVO Admin Panel',
      logout: 'Logout',
    },
    otp: {
      title: 'OTP Verification',
      subtitle: 'Enter the OTP code sent to your WhatsApp/Email',
      verifyBtn: 'Verify',
      resendOtp: 'Resend OTP',
      sentTo: 'Code sent to',
    },
    salary: {
      title: 'Weekly Salary',
      subtitle: 'Earn weekly salary by meeting requirements',
      eligibility: 'Eligibility',
      eligible: 'Eligible',
      notEligible: 'Not Eligible',
      directRefs: 'Direct Referrals',
      groupOmzet: 'Group Omzet',
      required: 'Required',
      current: 'Current',
      salaryAmount: 'Salary Amount',
      perWeek: '/week',
      claimSalary: 'Claim Weekly Salary',
      claimSuccess: 'Weekly salary claimed successfully!',
      alreadyClaimed: 'Already claimed this week',
      notEligibleMsg: 'You do not meet the requirements for weekly salary yet',
      salaryHistory: 'Salary History',
      weekNumber: 'Week',
      year: 'Year',
      amount: 'Amount',
      status: 'Status',
      paid: 'Paid',
      noHistory: 'No salary history yet',
      totalEarned: 'Total Salary Earned',
      lastClaimed: 'Last Claimed',
      neverClaimed: 'Never claimed',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
      claiming: 'Claiming...',
    },
    matching: {
      title: 'Matching Bonus',
      subtitle: 'Matching bonus from your binary network',
      leftLeg: 'Left Leg',
      rightLeg: 'Right Leg',
      leftOmzet: 'Left Omzet',
      rightOmzet: 'Right Omzet',
      members: 'members',
      weakerLeg: 'Weaker Leg',
      matchedOmzet: 'Matched Omzet',
      potentialBonus: 'Potential Bonus',
      levelRates: 'Level Rates',
      level: 'Level',
      rate: 'Rate',
      bonus: 'Bonus',
      claimMatching: 'Claim Matching Bonus',
      claimSuccess: 'Matching bonus claimed successfully!',
      noBonus: 'No matching bonus available to claim at this time',
      matchingHistory: 'Matching History',
      noHistory: 'No matching history yet',
      totalEarned: 'Total Matching Earned',
      loadFailed: 'Failed to Load Data',
      tryAgain: 'Try Again',
      claiming: 'Claiming...',
      binaryTree: 'Binary Tree',
    },
  },
};

export function t(lang: Language, key: string): string {
  const keys = key.split('.');
  let result: unknown = translations[lang];
  for (const k of keys) {
    result = (result as Record<string, unknown>)?.[k];
  }
  return (typeof result === 'string' ? result : key);
}

export function useT() {
  const { language } = useLangStore();
  return useCallback((key: string) => t(language, key), [language]);
}
