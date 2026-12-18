#!/bin/sh
set -e

echo "Running migrations..."
python manage.py migrate --noinput

if [ "$CREATE_SUPERUSER" = "true" ]; then
  echo "Creating superuser if not exists..."

  python manage.py shell <<'PY'
import os
from django.contrib.auth import get_user_model

User = get_user_model()

mobile = os.environ.get("ADMIN_MOBILE")
email = os.environ.get("ADMIN_EMAIL", "admin@farvin.test")
password = os.environ.get("ADMIN_PASSWORD")

# نرمال‌سازی شماره موبایل (اعداد فارسی -> انگلیسی و حذف فاصله‌ها)
mobile = mobile.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789")).replace(" ", "")

if not mobile or not password:
    raise RuntimeError(
        "ADMIN_MOBILE and ADMIN_PASSWORD must be set."
    )

if not User.objects.filter(is_superuser=True).exists():
    User.objects.create_superuser(
        mobile=mobile,
        email=email,
        password=password,
        first_name="مدیر",
        last_name="فاروین",
    )
    print("Superuser created successfully.")
else:
    print("Superuser already exists.")
PY
fi

exec "$@"