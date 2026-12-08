export interface User {
  id: number;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  stock: number;
  imageUrl: string | null;
}

export interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  product: Product;
}

export interface Cart {
  items: CartItem[];
}

export interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: string | number;
  product: Product;
}

export type PaymentMethod = "UPI_DEMO" | "CARD_DEMO" | "COD";

export type PaymentStatus = "PENDING" | "SUCCESS";

export type DemoResult = "SUCCESS" | "FAILURE";

export interface Order {
  id: number;
  total: string | number;
  status: string;
  paymentMethod?: PaymentMethod | null;
  paymentStatus?: PaymentStatus | null;
  createdAt: string;
  items: OrderItem[];
}

export interface Credentials {
  name: string;
  email: string;
  password: string;
}

export interface ProductFormValues {
  name: string;
  description: string;
  price: string;
  stock: string;
  imageUrl: string;
}