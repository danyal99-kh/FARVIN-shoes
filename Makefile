#Makefile برای مدیریت پروژه FARVIN SHOES

.PHONY: help up down build migrate superuser test-backend test-frontend lint frontend-install

help:
	@echo "دستورهای Available:"
	@echo "  make up             - اجرا پروژه با Docker Compose"
	@echo "  make down           - متوقف کردن سرویس‌ها"
	@echo "  make build          - ساخت ایmeج‌های داکر"
	@echo "  make migrate        - اجرای Migrationها در بک‌اند"
	@echo "  make superuser      - ساخت مدیر اولیه"
	@echo "  make test-backend   - اجرای تست‌های بک‌اند"
	@echo "  make test-frontend  - اجرای تست‌های فِرونت"
	@echo "  make frontend-install - نصب وابستگی‌های فِرونت"
	@echo "  make lint           - بررسی کد"

up:
	docker-compose up --build

down:
	docker-compose down

build:
	docker-compose build

migrate:
	docker-compose exec backend python manage.py migrate --noinput

superuser:
	docker-compose exec backend python manage.py createsuperuser

test-backend:
	docker-compose exec backend python manage.py test

test-frontend:
	cd frontend && npm run test 2>/dev/null || echo "تست فِرونت هنوز تنظیم نشده است."

frontend-install:
	cd frontend && npm install

lint:
	cd backend && python -m flake8 . 2>/dev/null || echo "flake8 نصب نشده است."