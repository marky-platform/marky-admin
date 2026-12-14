// Muestra el porcentaje sin ceros decimales sobrantes (15, no 15.00).
export const formatDiscount = (value: number | string) =>
  parseFloat(Number(value).toFixed(2)).toString();
