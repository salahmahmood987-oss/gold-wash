#!/bin/bash
# Gold Wash live API test suite — run after deploy.
# Base URL: https://gold-wash-api.salahmahmood987.workers.dev
# Uses a browser UA (workers.dev returns 1010 for curl's default UA).
BASE="https://gold-wash-api.salahmahmood987.workers.dev"
UA="Mozilla/5.0 (Linux; Android 12; SM-A315F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"

t() { echo "=== $1 ==="; }
j() { curl -s -A "$UA" -H 'Content-Type: application/json' "$@"; echo; }

t "1. GET /health"
j "$BASE/health"

t "2. Admin login +201550364683"
j -X POST "$BASE/api/auth/login" -d '{"phone_number":"+201550364683"}'

t "3. Test worker login +201001234567"
j -X POST "$BASE/api/auth/login" -d '{"phone_number":"+201001234567"}'

t "4. POST /users with role=admin requested (must be forced to customer)"
j -X POST "$BASE/api/users" -d '{"full_name":"عميل اختبار","phone_number":"+201009998877","role":"admin"}'

t "5. POST /auth/login unknown phone (auto-create customer)"
j -X POST "$BASE/api/auth/login" -d '{"phone_number":"+201008887766"}'

t "6. POST /vehicles (Friday must be filtered out of preferred_days)"
j -X POST "$BASE/api/vehicles" -d '{"user_id":4,"make_model":"هيونداي فيرنا","license_plate":"س ق د 1234","color":"أبيض","wash_type":"dry","weekly_frequency":2,"preferred_days":["Monday","Wednesday","Friday"],"latitude":30.0444,"longitude":31.2357,"location_notes":"تحت العمارة"}'

t "7. PUT /vehicles/1/location"
j -X PUT "$BASE/api/vehicles/1/location" -d '{"latitude":30.0450,"longitude":31.2360,"location_notes":"جنب البوابة"}'

t "8. GET /users/4/vehicles"
j "$BASE/api/users/4/vehicles"

t "9. Scheduler manual run for tomorrow 2026-12-07 (Monday)"
j -X POST "$BASE/api/admin/run-scheduler" -d '{"date":"2026-12-07"}'

t "10. Scheduler rerun same date (idempotent: createdCount must be 0)"
j -X POST "$BASE/api/admin/run-scheduler" -d '{"date":"2026-12-07"}'

t "11. Scheduler for Friday 2026-12-11 (must skip)"
j -X POST "$BASE/api/admin/run-scheduler" -d '{"date":"2026-12-11"}'

t "12. GET /worker/tasks?date=2026-12-07"
j "$BASE/api/worker/tasks?date=2026-12-07"

t "13. GET /worker/tasks/1"
j "$BASE/api/worker/tasks/1"

t "14. POST /worker/tasks/1/complete (photo required)"
j -X POST "$BASE/api/worker/tasks/1/complete" -d '{"completion_photo_url":"https://example.com/photo.jpg"}'

t "15. POST /complaints"
j -X POST "$BASE/api/complaints" -d '{"user_id":4,"vehicle_id":1,"daily_task_id":1,"complaint_type":"bad_wash","comment":"الغسيل مش نضيف"}'

t "16. PATCH /complaints/1/respond"
j -X PATCH "$BASE/api/complaints/1/respond" -d '{"admin_response":"آسفين، هنبعت عامل يعيد الغسلة بكرة.","status":"resolved"}'

t "17. POST /admin/workers"
j -X POST "$BASE/api/admin/workers" -d '{"full_name":"عامل جديد","phone_number":"+201007776655"}'

t "18. GET /admin/users"
j "$BASE/api/admin/users"

t "19. GET /admin/tasks"
j "$BASE/api/admin/tasks"

t "20. GET /admin/complaints"
j "$BASE/api/admin/complaints"

t "21. 404 route"
j "$BASE/api/nope"
