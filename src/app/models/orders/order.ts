import { OrderDetail } from './order-detail';

export interface Order {
  id: number;
  createdAt: string;
  total: number;
  details: OrderDetail[];
}
