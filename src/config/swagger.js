const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'BalikLagi REST API',
    version: '1.0.0',
    description:
      'Backend REST API aplikasi Kartu Loyalitas Digital & Reward Pelanggan UMKM (BalikLagi) — UCP 2 PWS.',
  },
  servers: [{ url: '/api', description: 'API Base Path (Lokal & Vercel)' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Cek status API dan koneksi Supabase PostgreSQL',
        security: [],
        responses: { 200: { description: 'Connected' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi akun ADMIN_UMKM atau CUSTOMER',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['full_name', 'email', 'phone_number', 'password'],
                properties: {
                  full_name: { type: 'string', example: 'Bintang Admin' },
                  email: { type: 'string', example: 'admin@baliklagi.com' },
                  phone_number: { type: 'string', example: '081234567890' },
                  password: { type: 'string', example: 'password123' },
                  role: { type: 'string', enum: ['ADMIN_UMKM', 'CUSTOMER'], example: 'ADMIN_UMKM' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Registrasi berhasil' }, 409: { description: 'Duplikat email/HP' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login menggunakan email atau nomor HP',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'password'],
                properties: {
                  identifier: { type: 'string', example: 'admin@baliklagi.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Berhasil login (access_token & refresh_token)' } },
      },
    },
    '/auth/refresh-token': {
      post: {
        tags: ['Auth'],
        summary: 'Perbarui Access Token menggunakan Refresh Token',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refresh_token'],
                properties: { refresh_token: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Access token baru berhasil dibuat' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout dan hapus Refresh Token dari database',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refresh_token'],
                properties: { refresh_token: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Logout berhasil' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Ambil profil user yang sedang login',
        responses: { 200: { description: 'Data profil user' } },
      },
    },
    '/stores': {
      get: {
        tags: ['1. Stores (CRUDS)'],
        summary: 'Daftar & cari toko UMKM',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama/kategori toko' },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'mine', in: 'query', schema: { type: 'boolean' }, description: 'Khusus ADMIN_UMKM' },
        ],
        responses: { 200: { description: 'Daftar toko' } },
      },
      post: {
        tags: ['1. Stores (CRUDS)'],
        summary: 'Tambah toko UMKM (ADMIN_UMKM)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'category', 'address'],
                properties: {
                  name: { type: 'string', example: 'Kopi Senja Jogja' },
                  category: { type: 'string', example: 'Kedai Kopi' },
                  address: { type: 'string', example: 'Jl. Ringroad Selatan, Bantul' },
                  description: { type: 'string', example: 'Kedai kopi UMKM mahasiswa' },
                  min_spend_amount: { type: 'integer', example: 10000 },
                  points_per_spend: { type: 'integer', example: 10 },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Toko ditambahkan' } },
      },
    },
    '/stores/{id}': {
      get: {
        tags: ['1. Stores (CRUDS)'],
        summary: 'Detail toko beserta katalog reward',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail toko' } },
      },
      put: {
        tags: ['1. Stores (CRUDS)'],
        summary: 'Update toko milik sendiri (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  category: { type: 'string' },
                  address: { type: 'string' },
                  min_spend_amount: { type: 'integer' },
                  points_per_spend: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Toko diperbarui' } },
      },
      delete: {
        tags: ['1. Stores (CRUDS)'],
        summary: 'Hapus toko milik sendiri (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Toko dihapus' } },
      },
    },
    '/rewards': {
      get: {
        tags: ['2. Rewards (CRUDS)'],
        summary: 'Daftar & cari katalog reward',
        parameters: [
          { name: 'store_id', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari judul reward' },
        ],
        responses: { 200: { description: 'Daftar reward' } },
      },
      post: {
        tags: ['2. Rewards (CRUDS)'],
        summary: 'Tambah reward baru (ADMIN_UMKM)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['store_id', 'title', 'points_required', 'stock'],
                properties: {
                  store_id: { type: 'integer', example: 1 },
                  title: { type: 'string', example: 'Gratis 1 Es Kopi Susu' },
                  description: { type: 'string', example: 'Berlaku semua varian regular' },
                  points_required: { type: 'integer', example: 50 },
                  stock: { type: 'integer', example: 20 },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Reward ditambahkan' } },
      },
    },
    '/rewards/{id}': {
      get: {
        tags: ['2. Rewards (CRUDS)'],
        summary: 'Detail reward',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail reward' } },
      },
      put: {
        tags: ['2. Rewards (CRUDS)'],
        summary: 'Update reward (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  points_required: { type: 'integer' },
                  stock: { type: 'integer' },
                  is_active: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Reward diperbarui' } },
      },
      delete: {
        tags: ['2. Rewards (CRUDS)'],
        summary: 'Hapus reward (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Reward dihapus' } },
      },
    },
    '/member-cards': {
      get: {
        tags: ['3. Member Cards (CRUDS)'],
        summary: 'Daftar & cari kartu member',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama toko / nama & HP pelanggan' },
          { name: 'store_id', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Daftar kartu member' } },
      },
      post: {
        tags: ['3. Member Cards (CRUDS)'],
        summary: 'Gabung member (CUSTOMER) atau daftarkan member via HP (ADMIN_UMKM)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['store_id'],
                properties: {
                  store_id: { type: 'integer', example: 1 },
                  phone_number: { type: 'string', example: '089876543210', description: 'Wajib jika dibuat oleh ADMIN_UMKM' },
                  notes: { type: 'string', example: 'Pelanggan tetap pagi' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Kartu member dibuat' } },
      },
    },
    '/member-cards/{id}': {
      get: {
        tags: ['3. Member Cards (CRUDS)'],
        summary: 'Detail kartu member',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail kartu' } },
      },
      put: {
        tags: ['3. Member Cards (CRUDS)'],
        summary: 'Update status/catatan member (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
                  notes: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Kartu diperbarui' } },
      },
      delete: {
        tags: ['3. Member Cards (CRUDS)'],
        summary: 'Keluar/hapus kartu member',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Kartu dihapus' } },
      },
    },
    '/transactions': {
      get: {
        tags: ['4. Point Transactions (CRUDS)'],
        summary: 'Riwayat & pencarian transaksi poin',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nota, nama pelanggan, atau nama toko' },
          { name: 'store_id', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Daftar transaksi' } },
      },
      post: {
        tags: ['4. Point Transactions (CRUDS)'],
        summary: 'Catat belanja & tambah poin atomic (ADMIN_UMKM)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['member_card_id', 'transaction_amount'],
                properties: {
                  member_card_id: { type: 'integer', example: 1 },
                  transaction_amount: { type: 'integer', example: 55000 },
                  receipt_note: { type: 'string', example: 'NOTA-001' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Transaksi dicatat & poin ditambahkan' } },
      },
    },
    '/transactions/{id}': {
      get: {
        tags: ['4. Point Transactions (CRUDS)'],
        summary: 'Detail transaksi poin',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail transaksi' } },
      },
      put: {
        tags: ['4. Point Transactions (CRUDS)'],
        summary: 'Koreksi nominal transaksi & sesuaikan saldo poin atomic (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  transaction_amount: { type: 'integer', example: 60000 },
                  receipt_note: { type: 'string', example: 'NOTA-001-REV' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Transaksi dikoreksi' } },
      },
      delete: {
        tags: ['4. Point Transactions (CRUDS)'],
        summary: 'Batalkan transaksi & kurangi poin atomic (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Transaksi dibatalkan' } },
      },
    },
    '/redemptions': {
      get: {
        tags: ['5. Reward Redemptions (CRUDS)'],
        summary: 'Daftar & pencarian tiket penukaran reward',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari kode tiket atau nama reward' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'COMPLETED', 'REJECTED'] } },
        ],
        responses: { 200: { description: 'Daftar tiket penukaran' } },
      },
      post: {
        tags: ['5. Reward Redemptions (CRUDS)'],
        summary: 'Tukar poin dengan reward secara atomic (CUSTOMER)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['reward_id'],
                properties: { reward_id: { type: 'integer', example: 1 } },
              },
            },
          },
        },
        responses: { 201: { description: 'Tiket penukaran PENDING diterbitkan' } },
      },
    },
    '/redemptions/{id}': {
      get: {
        tags: ['5. Reward Redemptions (CRUDS)'],
        summary: 'Detail tiket penukaran',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail tiket' } },
      },
      put: {
        tags: ['5. Reward Redemptions (CRUDS)'],
        summary: 'Verifikasi tiket ke COMPLETED atau REJECTED (ADMIN_UMKM)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: { status: { type: 'string', enum: ['COMPLETED', 'REJECTED'], example: 'COMPLETED' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Status tiket diperbarui' } },
      },
      delete: {
        tags: ['5. Reward Redemptions (CRUDS)'],
        summary: 'Batalkan tiket PENDING & kembalikan poin/stok atomic (CUSTOMER)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Tiket dibatalkan' } },
      },
    },
    '/chat': {
      post: {
        tags: ['Bonus. AI Chatbot'],
        summary: 'Tanya Asisten AI BalikLagi sesuai data akun & role user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  message: {
                    type: 'string',
                    example: 'Poin aku sekarang cukup buat tukar hadiah apa saja?',
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Balasan dari Asisten AI BalikLagi' } },
      },
    },
  },
};

module.exports = swaggerSpec;