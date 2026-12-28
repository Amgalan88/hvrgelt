/** Хүргэлтийн үнээс хүргэгчид ногдох хувь */
export const COURIER_SHARE = 0.8;

export const courierIncome = (price: number) => Math.round(price * COURIER_SHARE);
