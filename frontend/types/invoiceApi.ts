export interface CreateInvoiceItemToppingRequest {
  toppingId: number;
  quantity: number;
}

export interface CreateInvoiceItemRequest {
  productId: number;
  quantity: number;
  sugarLevel?: number;
  iceLevel?: number;
  toppings?: CreateInvoiceItemToppingRequest[];
}

export type PaymentMethodEnum = 'CASH' | 'TRANSFER';

export interface CreateInvoiceRequest {
  paymentMethod: PaymentMethodEnum;
  items: CreateInvoiceItemRequest[];
}

export interface InvoiceDetailToppingResponse {
  toppingId: number;
  toppingName: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceDetailResponse {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sugarLevel?: number;
  iceLevel?: number;
  toppings: InvoiceDetailToppingResponse[];
}

export interface InvoiceResponse {
  invoiceId: number;
  userId: number;
  staffName: string;
  paymentMethod: PaymentMethodEnum;
  voucherId?: number;
  voucherCode?: string;
  subtotal?: number;
  discountAmount?: number;
  vat?: number;
  totalAmount: number;
  createdAt: string;
  items: InvoiceDetailResponse[];
}

