import api from "../api";

export type PaymentInitiateResponse = {
  success: boolean;
  transaction_id: string;
  amount: number;
  status: string;
  message: string;
};

export type PaymentCallbackResponse = {
  success: boolean;
  transaction_id: string;
  status: string;
};

/**
 * شروع فرآیند پرداخت (placeholder در نسخه ۱)
 */
export async function initiatePayment(orderId: number): Promise<PaymentInitiateResponse> {
  const { data } = await api.post<PaymentInitiateResponse>("/payments/initiate/", {
    order_id: orderId,
  });
  return data;
}

/**
 * Callback درگاه پرداخت
 */
export async function paymentCallback(payload: {
  transaction_id: string;
  status: string;
}): Promise<PaymentCallbackResponse> {
  const { data } = await api.post<PaymentCallbackResponse>(
    "/payments/callback/",
    payload
  );
  return data;
}

/**
 * لیست تراکنش‌های کاربر
 */
export async function fetchTransactions() {
  const { data } = await api.get<{ success: boolean; transactions: any[] }>(
    "/payments/"
  );
  return data.transactions;
}