<?php
// Isi data MySQL dari hosting (cPanel > MySQL Databases) dan kunci rahasia.
// File ini jangan dibagikan. Kunci yang sama diisi di Vercel sebagai DB_API_KEY.
return [
    'host'    => 'localhost',
    'port'    => 3306,
    'name'    => 'NAMA_DATABASE',
    'user'    => 'USER_DATABASE',
    'pass'    => 'PASSWORD_DATABASE',
    // Buat dengan: openssl rand -hex 32  (atau karang sendiri, minimal 32 karakter)
    'api_key' => 'GANTI_DENGAN_KUNCI_RAHASIA_YANG_PANJANG',
];
