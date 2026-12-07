-- Gold Wash — seed data (run AFTER schema.sql).
-- Admin = Salah's two numbers (role=admin). Test worker for audits.
-- Upsert: re-running this never duplicates, and it upgrades the role
-- if the phone was already registered as a customer.

INSERT INTO users (full_name, phone_number, role, created_at)
VALUES ('صلاح', '+201550364683', 'admin', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
ON CONFLICT(phone_number) DO UPDATE SET full_name = excluded.full_name, role = 'admin';

INSERT INTO users (full_name, phone_number, role, created_at)
VALUES ('صلاح', '+201515149075', 'admin', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
ON CONFLICT(phone_number) DO UPDATE SET full_name = excluded.full_name, role = 'admin';

INSERT INTO users (full_name, phone_number, role, created_at)
VALUES ('عامل اختبار', '+201001234567', 'worker', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
ON CONFLICT(phone_number) DO UPDATE SET full_name = excluded.full_name, role = 'worker';
