-- StorePulse Store Rating Management System
-- Sample Seed Data for MySQL
-- Demo Passwords (hashed with bcrypt cost 10):
--   Admin:       Admin@1234
--   Store Owner: Owner@1234
--   Normal User: User@12345

USE store_rating_system;

INSERT IGNORE INTO users (id, name, email, password, address, role) VALUES
  (1, 'System Administrator HQ', 'admin@storepulse.io', '$2b$10$J13hfypzl26Ewk4T0oqbe.jHEasFV/Kw2MFPQAJ5ASlpjQaGsoIda', '400 Montgomery Street, Suite 1200, San Francisco, CA 94104', 'admin'),
  (2, 'Vikramaditya Rajendra Nair', 'vikram.owner@storepulse.io', '$2b$10$r2EEY9g9caXu58bn1rnGMO47Y7VJQ/7UcRovmcL7eETHUoybeYo9K', '215 Mercer Street, Floor 2, Seattle, WA 98109', 'store_owner'),
  (3, 'Meenakshi Sundaram Iyer', 'meenakshi.owner@storepulse.io', '$2b$10$r2EEY9g9caXu58bn1rnGMO47Y7VJQ/7UcRovmcL7eETHUoybeYo9K', '742 Congress Avenue, Suite 310, Austin, TX 78701', 'store_owner'),
  (4, 'Ananya Deshmukh Kulkarni', 'ananya.user@storepulse.io', '$2b$10$K/vPi5TszmHj0grcaV5LquLsnVoiiFisY3PsX91cGTzSAvPjwX82u', '1180 Peachtree Street NE, Atlanta, GA 30309', 'user'),
  (5, 'Rohanpritam Singhania Jr', 'rohan.user@storepulse.io', '$2b$10$K/vPi5TszmHj0grcaV5LquLsnVoiiFisY3PsX91cGTzSAvPjwX82u', '55 East Monroe Street, Chicago, IL 60603', 'user'),
  (6, 'Siddharth Narayan Menon', 'siddharth.user@storepulse.io', '$2b$10$K/vPi5TszmHj0grcaV5LquLsnVoiiFisY3PsX91cGTzSAvPjwX82u', '88 Broad Street, Boston, MA 02110', 'user');

INSERT IGNORE INTO stores (id, name, email, address, owner_id) VALUES
  (1, 'Apex Artisanal Coffee Roasters', 'hello@apexroasters.com', '104 Pine Street, Downtown Core, Seattle, WA 98101', 2),
  (2, 'Veridian Organic Market & Deli', 'care@veridianmarket.com', '510 South Lamar Boulevard, Austin, TX 78704', 3),
  (3, 'Northstar Precision Electronics', 'support@northstarelectronics.com', '890 Westlake Avenue North, Seattle, WA 98109', 2),
  (4, 'Harborview Books & Stationery', 'desk@harborviewbooks.com', '330 Newbury Street, Back Bay, Boston, MA 02115', 3),
  (5, 'Solstice Home Furnishings Co.', 'concierge@solsticehome.com', '620 North Michigan Avenue, Chicago, IL 60611', 2);

INSERT IGNORE INTO ratings (user_id, store_id, rating) VALUES
  (4, 1, 5),
  (5, 1, 4),
  (6, 1, 5),
  (4, 2, 4),
  (5, 2, 5),
  (4, 3, 3),
  (6, 3, 4),
  (5, 4, 5),
  (6, 5, 4);
