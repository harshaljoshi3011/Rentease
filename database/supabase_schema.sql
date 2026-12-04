-- Run this SQL in Supabase -> SQL Editor -> New Query
CREATE TABLE IF NOT EXISTS rental_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_code TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  city TEXT NOT NULL,
  total_monthly_rent INT NOT NULL,
  total_deposit INT NOT NULL,
  items JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE rental_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert their own orders"
ON rental_orders FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own orders"
ON rental_orders FOR SELECT
USING (auth.uid() = user_id);
