CREATE DATABASE IF NOT EXISTS rentease_db;
USE rentease_db;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category ENUM('Furniture', 'Appliances', 'Packages') NOT NULL,
  sub_category VARCHAR(80) NOT NULL,
  monthly_rent INT NOT NULL,
  deposit INT NOT NULL,
  tenure_options JSON NOT NULL,
  rating DECIMAL(2,1) DEFAULT 4.5,
  in_stock BOOLEAN DEFAULT TRUE,
  badge VARCHAR(50),
  image_url VARCHAR(500) NOT NULL,
  specs JSON NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(100) NOT NULL,
  product_id INT NOT NULL,
  tenure_months INT NOT NULL DEFAULT 6,
  quantity INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rental_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(30) UNIQUE NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  delivery_address TEXT NOT NULL,
  city VARCHAR(60) NOT NULL,
  total_monthly_rent INT NOT NULL,
  total_deposit INT NOT NULL,
  status ENUM('Confirmed', 'Out for Delivery', 'Active Rental') DEFAULT 'Confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO products (name, category, sub_category, monthly_rent, deposit, tenure_options, rating, in_stock, badge, image_url, specs, description) VALUES
('Nordic 3-Seater Fabric Sofa', 'Furniture', 'Living Room', 1299, 2500, '[3, 6, 12]', 4.8, TRUE, 'Bestseller', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80', '["Solid Pine Frame", "Stain-Resistant Fabric", "Seats 3 Adults"]', 'Plush ergonomic 3-seater sofa crafted for modern apartments with removable washable cushion covers.'),
('Queen Size Engineered Wood Bed', 'Furniture', 'Bedroom', 1099, 2000, '[3, 6, 12]', 4.7, TRUE, 'Free Delivery', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80', '["60x78 Inch Queen", "Box Storage", "Walnut Finish"]', 'Sturdy queen-size bed with hydraulic under-bed storage and smooth matte walnut lamination.'),
('ErgoPro Mesh Work-From-Home Desk & Chair', 'Furniture', 'Study & Office', 899, 1500, '[3, 6, 12]', 4.9, TRUE, 'WFH Essential', 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80', '["Lumbar Support", "120cm Wide Desk", "Cable Tray"]', 'Complete remote-work workstation pairing a breathable mesh chair with an engineered oak desk.'),
('4-Seater Solid Sheesham Dining Set', 'Furniture', 'Dining', 1199, 2200, '[6, 12]', 4.6, TRUE, 'Solid Wood', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80', '["100% Sheesham Wood", "4 Cushioned Chairs", "Scratch Resistant"]', 'Warm honey-finish dining table with four high-back cushioned chairs.'),
('Samsung 253L Frost-Free Double Door Fridge', 'Appliances', 'Refrigerators', 1149, 2200, '[3, 6, 12]', 4.8, TRUE, '3-Star Inverter', 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=800&q=80', '["253 Litres", "Digital Inverter", "Convertible Freezer"]', 'Energy-efficient frost-free double door refrigerator ideal for families and shared flats.'),
('LG 7kg Front-Load Fully Automatic Washer', 'Appliances', 'Washing Machines', 999, 2000, '[3, 6, 12]', 4.9, TRUE, 'Top Rated', 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80', '["7 kg Capacity", "In-Built Heater", "1200 RPM Spin"]', 'Direct-drive front-load washing machine with steam hygiene wash and low-noise motor.'),
('Daikin 1.5 Ton 5-Star Inverter Split AC', 'Appliances', 'Air Conditioners', 1699, 3500, '[6, 12]', 4.8, TRUE, 'Free Installation', 'https://images.unsplash.com/photo-1631545806609-c2b999c8f4c6?auto=format&fit=crop&w=800&q=80', '["1.5 Ton Cooling", "Copper Condenser", "PM 2.5 Filter"]', 'Rapid cooling split AC with free standard copper piping and doorstep installation.'),
('Sony 43-Inch 4K Ultra HD Smart LED TV', 'Appliances', 'Entertainment', 1399, 2800, '[3, 6, 12]', 4.7, TRUE, '4K HDR', 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=800&q=80', '["43-Inch 4K UHD", "Google TV OS", "Dolby Audio"]', 'Crisp 4K smart television with built-in Chromecast, Netflix, Prime Video, and wall mount.'),
('1BHK Complete Starter Combo', 'Packages', 'Home Packages', 2899, 5000, '[6, 12]', 4.9, TRUE, 'Save 25%', 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80', '["Queen Bed + Mattress", "3-Seater Sofa", "Fridge + Washer"]', 'All-in-one move-in bundle covering bedroom, living room, and kitchen essentials.'),
('Smart Kitchen & Laundry Duo', 'Packages', 'Appliance Combos', 1899, 3600, '[3, 6, 12]', 4.8, TRUE, 'Popular Combo', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80', '["253L Fridge", "7kg Washing Machine", "Free Maintenance"]', 'Essential daily appliance combo with zero maintenance charges and 48-hour delivery.');
