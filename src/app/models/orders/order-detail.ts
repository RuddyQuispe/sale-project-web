/** One line of an order, with the unit price charged when the order was placed. */
export interface OrderDetail {
  productId: number;
  quantity: number;
  unitPrice: number;
}
