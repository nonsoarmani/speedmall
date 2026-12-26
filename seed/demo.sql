-- Demo sellers and products so the mall is not empty. Safe to run more than once.
--   Local:  npm run db:seed:local
--   Live:   npx wrangler d1 execute speedmall --remote --file seed/demo.sql
-- Demo sellers cannot sign in. Their WhatsApp number is the deliberately invalid 2340000000000, so
-- "Continue to WhatsApp" will not reach a real person. Photos are generic stock images, not the items.
-- Remove demo data later with:  DELETE FROM users WHERE email LIKE 'demo-%@example.invalid';

INSERT OR IGNORE INTO users (id, email, password_hash, role, role_locked, display_name, avatar, city, interests, assigned_world, seller_verified) VALUES
 ('d0000000-0000-4000-8000-000000000001', 'demo-freshbasket@example.invalid', '!', 'seller', 1, 'FreshBasket Foods',    'store', 'Lagos',         '["groceries"]', 'grocery', 1),
 ('d0000000-0000-4000-8000-000000000002', 'demo-mamaspantry@example.invalid',  '!', 'seller', 1, 'Mama''s Pantry',       'store', 'Abuja',         '["groceries"]', 'grocery', 0),
 ('d0000000-0000-4000-8000-000000000003', 'demo-greenmarket@example.invalid',  '!', 'seller', 1, 'Green Market Produce', 'store', 'Port Harcourt', '["groceries"]', 'grocery', 0);

INSERT OR IGNORE INTO seller_contacts (seller_id, whatsapp_number) VALUES
 ('d0000000-0000-4000-8000-000000000001', '2340000000000'),
 ('d0000000-0000-4000-8000-000000000002', '2340000000000'),
 ('d0000000-0000-4000-8000-000000000003', '2340000000000');

INSERT OR IGNORE INTO subscriptions (seller_id, status, paid_until) VALUES
 ('d0000000-0000-4000-8000-000000000001', 'active', unixepoch() + 365 * 86400),
 ('d0000000-0000-4000-8000-000000000002', 'active', unixepoch() + 365 * 86400),
 ('d0000000-0000-4000-8000-000000000003', 'active', unixepoch() + 365 * 86400);

INSERT OR IGNORE INTO products (id, seller_id, title, description, category, world, price, original_price, image_url, stock) VALUES
 ('d1000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'Premium Rice 10kg',      'Clean, stone-free long grain rice.',      'groceries', 'grocery', 14500, 22000, 'https://images.pexels.com/photos/9705830/pexels-photo-9705830.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 40),
 ('d1000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 'Pure Vegetable Oil 5L',  'Sealed 5 litre keg, fresh batch.',        'groceries', 'grocery',  9800, 14500, 'https://images.pexels.com/photos/33783/olive-oil-salad-dressing-cooking-olive.jpg?auto=compress&cs=tinysrgb&h=650&w=940', 25),
 ('d1000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000001', 'Tomato Paste x12',      'Carton of 12 tins.',                      'groceries', 'grocery',  3900,  6500, 'https://images.pexels.com/photos/9705830/pexels-photo-9705830.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 60),
 ('d1000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000002', 'Crate of Eggs (30)',    'Farm fresh, packed same day.',            'groceries', 'grocery',  3600,  5200, 'https://images.pexels.com/photos/35993723/pexels-photo-35993723.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 30),
 ('d1000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000002', 'Family Bread x3',       'Three soft loaves, baked this morning.',  'groceries', 'grocery',  2400,  3600, 'https://images.pexels.com/photos/35993723/pexels-photo-35993723.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 50),
 ('d1000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000002', 'Milk Powder 900g',      'Full cream, sealed tin.',                 'groceries', 'grocery',  6900,  9800, 'https://images.pexels.com/photos/4113305/pexels-photo-4113305.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 20),
 ('d1000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000003', 'Plantain Bunch',        'Large ripe plantain, about 8 fingers.',   'groceries', 'grocery',  2800,  4500, 'https://images.pexels.com/photos/16243826/pexels-photo-16243826.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 35),
 ('d1000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000003', 'Onions 5kg',            'Dry, firm onions straight from the farm.','groceries', 'grocery',  4200,  7000, 'https://images.pexels.com/photos/9705830/pexels-photo-9705830.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 45),
 ('d1000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000003', 'Coffee Beans 500g',     'Medium roast, freshly packed.',           'groceries', 'grocery',  5900,  8800, 'https://images.pexels.com/photos/8101207/pexels-photo-8101207.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 15);
