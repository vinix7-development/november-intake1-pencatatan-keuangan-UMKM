-- Data contoh: akun demo@umkm.test / demo1234 dengan transaksi 3 bulan terakhir.
-- Jalankan SETELAH schema.sql. Boleh dilewati kalau tidak butuh data contoh.
DO $$
DECLARE
  b BIGINT; u BIGINT; kas BIGINT; rek BIGINT;
  bulan DATE;
  i INT;
  jual BIGINT[] := ARRAY[9200000, 10500000, 9800000];
  bahan BIGINT[] := ARRAY[4300000, 4900000, 5200000];
  promo BIGINT[] := ARRAY[50000, 50000, 650000];
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE lower(email) = 'demo@umkm.test') THEN
    RAISE NOTICE 'Akun demo sudah ada, seed dilewati.';
    RETURN;
  END IF;

  INSERT INTO businesses (name, business_type) VALUES ('Usaha Demo', 'Kuliner') RETURNING id INTO b;
  INSERT INTO users (business_id, name, email, password_hash)
  VALUES (b, 'Pemilik Demo', 'demo@umkm.test', '$2b$10$6w.9vtIpYRUZYuZ179s1HO8iOxjH5mReqTMXUYG3lsIg0lqD9kLqm')
  RETURNING id INTO u;

  INSERT INTO accounts (business_id, name, initial_balance) VALUES (b, 'Kas', 1000000) RETURNING id INTO kas;
  INSERT INTO accounts (business_id, name, initial_balance) VALUES (b, 'Rekening', 15000000) RETURNING id INTO rek;

  INSERT INTO categories (business_id, name, grp) VALUES
    (b, 'Penjualan toko', 'penjualan'), (b, 'Pendapatan lain', 'pendapatan_lain'), (b, 'Modal pemilik', 'modal'),
    (b, 'Bahan baku', 'hpp'), (b, 'Gaji', 'operasional'), (b, 'Sewa', 'operasional'),
    (b, 'Listrik & air', 'operasional'), (b, 'Transport', 'operasional'), (b, 'Promosi', 'operasional'),
    (b, 'Ambil pribadi', 'prive');

  FOR i IN 1..3 LOOP
    bulan := (date_trunc('month', CURRENT_DATE) - make_interval(months => 3 - i))::date;

    INSERT INTO incomes (business_id, account_id, category_id, user_id, amount, occurred_on)
    SELECT b, kas, c.id, u, jual[i] * 4 / 10, LEAST(bulan, CURRENT_DATE)
      FROM categories c WHERE c.business_id = b AND c.name = 'Penjualan toko';
    INSERT INTO incomes (business_id, account_id, category_id, user_id, amount, occurred_on)
    SELECT b, rek, c.id, u, jual[i] * 6 / 10, LEAST(bulan + 14, CURRENT_DATE)
      FROM categories c WHERE c.business_id = b AND c.name = 'Penjualan toko';

    INSERT INTO expenses (business_id, account_id, category_id, user_id, amount, occurred_on)
    SELECT b, x.acc, c.id, u, x.amount, LEAST(bulan + x.day - 1, CURRENT_DATE)
      FROM (VALUES ('Bahan baku', rek, bahan[i], 3), ('Sewa', rek, 900000::bigint, 5),
                   ('Gaji', rek, 1500000::bigint, 20), ('Listrik & air', kas, 350000::bigint, 12),
                   ('Promosi', kas, promo[i], 18), ('Ambil pribadi', rek, 1000000::bigint, 24))
           AS x(cat, acc, amount, day)
      JOIN categories c ON c.business_id = b AND c.name = x.cat;
  END LOOP;

  INSERT INTO budgets (business_id, category_id, month, limit_amount)
  SELECT b, c.id, date_trunc('month', CURRENT_DATE)::date, x.lim
    FROM (VALUES ('Bahan baku', 5000000::bigint), ('Gaji', 1500000::bigint),
                 ('Promosi', 500000::bigint), ('Listrik & air', 400000::bigint)) AS x(cat, lim)
    JOIN categories c ON c.business_id = b AND c.name = x.cat;
END $$;
