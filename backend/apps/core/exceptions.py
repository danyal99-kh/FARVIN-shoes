"""
 مدیریت سفارشی خطاهای API برای پاسخ‌های یکپارچه و امن.
 """

from rest_framework.views import exception_handler
from rest_framework.response import Response


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        custom_response = {
            "success": False,
            "error": response.data,
            "status_code": response.status_code,
        }
        response.data = custom_response

    return response