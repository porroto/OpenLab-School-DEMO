# Auth Testing Playbook (Emergent Google Auth)

## Step 1: Create Test User & Session (bypass Google)
```bash
mongosh test_database --eval "
var userId = 'user_' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'teacher.demo@openlab.test',
  name: 'Ms. Chen (Demo)',
  picture: 'https://via.placeholder.com/150',
  role: 'teacher',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('SESSION: ' + sessionToken);
print('USER: ' + userId);
"
```

## Step 2: Backend API Tests
```bash
API=https://sat-academy.preview.emergentagent.com/api
# whoami
curl -X GET "$API/auth/me" -H "Authorization: Bearer $SESSION"
# logout
curl -X POST "$API/auth/logout" -H "Authorization: Bearer $SESSION"
```

## Step 3: Browser cookie set (playwright)
```python
await page.context.add_cookies([{
  "name": "session_token",
  "value": SESSION,
  "domain": "sat-academy.preview.emergentagent.com",
  "path": "/",
  "httpOnly": True,
  "secure": True,
  "sameSite": "None",
}])
await page.goto("https://sat-academy.preview.emergentagent.com/dashboard")
```

## Role mapping rules
- Email in `role_map` collection → assigned role
- Else default → `student`
- Existing users retain their previously-assigned role

## Test emails seeded
- teacher.demo@openlab.test → teacher
- admin.demo@openlab.test → admin
- family.demo@openlab.test → family
- student.demo@openlab.test → student

## Success indicators
- ✅ GET /api/auth/me returns 200 with user + role
- ✅ Cookie session_token set httpOnly, secure, SameSite=None
- ✅ Dashboard loads (no redirect to /) for authenticated user
- ✅ Logout clears cookie + deletes session; subsequent /auth/me returns 401
