DROP TABLE IF EXISTS stock_bookings;
DROP TABLE IF EXISTS stock;
CREATE TABLE stock  (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL UNIQUE,
    copies INT NOT NULL CHECK (copies>=0)
);
CREATE TABLE stock_bookings  (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    customer TEXT NOT NULL
);
INSERT INTO stock (title,copies) VALUES ('Catan',1);
SELECT * FROM stock;


BEGIN;
SELECT copies FROM stock WHERE title = 'Catan' FOR UPDATE;
INSERT INTO stock_bookings(title,customer) VALUES ('Catan','Asha');
UPDATE stock SET copies =copies -1 WHERE title = 'Catan';
UPDATE stock SET copies =copies -1 WHERE title = 'Catan';