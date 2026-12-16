#!/bin/sh
set -e

echo "Running migrations..."
python manage.py migrate --noinput

if [ "$CREATE_SUPERUSER" = "true" ]; then
  echo "Creating superuser if not exists..."
  ADMIN_MOBILE="${ADMIN_MOBILE:-09120000000}"
  ADMIN_EMAIL="${ADMIN_EMAIL:-admin@farvin.test}"
  ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

  python manage.py shell -c "
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(is_superuser=True).exists():
    User.objects.create_superuser('$ADMIN_MOBILE', '$ADMIN_EMAIL', '$ADMIN_PASSWORD')
    print('Superuser created: mobile=$ADMIN_MOBILE / password=$ADMIN_PASSWORD')
else:
    print('Superuser already exists.')
"
fi

exec "$@"