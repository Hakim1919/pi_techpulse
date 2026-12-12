# make_admin.py
from app.db import SessionLocal
from app.models.user import User

# 1. Start a DB session
db = SessionLocal()

# 2. Enter the email you want to make Admin
TARGET_EMAIL = "y.benamorcherif24296@pi.tn"  # <--- REPLACE THIS WITH YOUR EMAIL

# 3. Find the user
user = db.query(User).filter(User.email == TARGET_EMAIL).first()

if user:
    # 4. Update role
    user.role = "ADMIN"
    db.commit()
    print(f"✅ SUCCESS: User {user.email} is now an ADMIN.")
else:
    print(f"❌ ERROR: User {TARGET_EMAIL} not found. Did you register first?")

db.close()