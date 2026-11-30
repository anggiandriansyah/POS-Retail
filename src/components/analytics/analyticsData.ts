export type Timeframe = 'today' | '7d' | '30d' | 'month';
export type ChartType = 'line' | 'bar' | 'pie';

export interface RevenuePoint {
  label: string;
  value: number;
  orders: number;
}

export interface TopProductMetric {
  name: string;
  qty: number;
  revenue: number;
  category: string;
}

export interface PaymentBreakdown {
  method: string;
  count: number;
  total: number;
  color: string;
  percent: number;
}

export interface AnalyticsDataset {
  revenueTimeline: RevenuePoint[];
  topProducts: TopProductMetric[];
  payments: PaymentBreakdown[];
  grossRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  netProfit: number;
}

export function getAnalyticsData(timeframe: Timeframe): AnalyticsDataset {
  if (timeframe === 'today') {
    return {
      revenueTimeline: [
        { label: '08:00', value: 450000, orders: 5 },
        { label: '10:00', value: 980000, orders: 12 },
        { label: '12:00', value: 1850000, orders: 24 },
        { label: '14:00', value: 1120000, orders: 14 },
        { label: '16:00', value: 1480000, orders: 19 },
        { label: '18:00', value: 2650000, orders: 34 },
        { label: '20:00', value: 1950000, orders: 25 },
        { label: '21:30', value: 720000, orders: 9 },
      ],
      topProducts: [
        { name: 'Kopi Susu Gula Aren 250ml', qty: 42, revenue: 1050000, category: 'Minuman' },
        { name: 'Roti Bakar Cokelat Keju', qty: 31, revenue: 620000, category: 'Makanan' },
        { name: 'Air Mineral 600ml', qty: 50, revenue: 250000, category: 'Minuman' },
        { name: 'Matcha Latte Ice', qty: 22, revenue: 550000, category: 'Minuman' },
        { name: 'Croissant Butter', qty: 16, revenue: 480000, category: 'Bakery' },
      ],
      payments: [
        { method: 'QRIS', count: 78, total: 6680000, color: 'var(--price-blue)', percent: 60 },
        { method: 'CASH', count: 44, total: 3450000, color: 'var(--price-emerald)', percent: 31 },
        { method: 'TRANSFER', count: 16, total: 1070000, color: 'var(--owner-text)', percent: 9 },
      ],
      grossRevenue: 11200000,
      totalOrders: 138,
      avgOrderValue: 81159,
      netProfit: 4704000,
    };
  }

  if (timeframe === '30d' || timeframe === 'month') {
    return {
      revenueTimeline: [
        { label: 'Minggu 1', value: 43500000, orders: 540 },
        { label: 'Minggu 2', value: 49800000, orders: 620 },
        { label: 'Minggu 3', value: 55200000, orders: 700 },
        { label: 'Minggu 4', value: 63500000, orders: 810 },
      ],
      topProducts: [
        { name: 'Kopi Susu Gula Aren 250ml', qty: 1020, revenue: 25500000, category: 'Minuman' },
        { name: 'Roti Bakar Cokelat Keju', qty: 680, revenue: 13600000, category: 'Makanan' },
        { name: 'Croissant Butter', qty: 440, revenue: 13200000, category: 'Bakery' },
        { name: 'Matcha Latte Ice', qty: 395, revenue: 9875000, category: 'Minuman' },
        { name: 'Espresso Double Shot', qty: 420, revenue: 8400000, category: 'Minuman' },
      ],
      payments: [
        { method: 'QRIS', count: 1620, total: 127200000, color: 'var(--price-blue)', percent: 60 },
        { method: 'CASH', count: 810, total: 63600000, color: 'var(--price-emerald)', percent: 30 },
        { method: 'TRANSFER', count: 240, total: 21200000, color: 'var(--owner-text)', percent: 10 },
      ],
      grossRevenue: 212000000,
      totalOrders: 2670,
      avgOrderValue: 79400,
      netProfit: 89040000,
    };
  }

  return {
    revenueTimeline: [
      { label: 'Kamis', value: 6800000, orders: 88 },
      { label: 'Jumat', value: 8900000, orders: 112 },
      { label: 'Sabtu', value: 12400000, orders: 156 },
      { label: 'Minggu', value: 14200000, orders: 178 },
      { label: 'Senin', value: 7100000, orders: 92 },
      { label: 'Selasa', value: 7900000, orders: 104 },
      { label: 'Hari Ini', value: 9500000, orders: 120 },
    ],
    topProducts: [
      { name: 'Kopi Susu Gula Aren 250ml', qty: 245, revenue: 6125000, category: 'Minuman' },
      { name: 'Roti Bakar Cokelat Keju', qty: 180, revenue: 3600000, category: 'Makanan' },
      { name: 'Croissant Butter', qty: 115, revenue: 3450000, category: 'Bakery' },
      { name: 'Matcha Latte Ice', qty: 95, revenue: 2375000, category: 'Minuman' },
      { name: 'French Fries Crispy', qty: 88, revenue: 1760000, category: 'Snack' },
    ],
    payments: [
      { method: 'QRIS', count: 462, total: 39520000, color: 'var(--price-blue)', percent: 59 },
      { method: 'CASH', count: 226, total: 20640000, color: 'var(--price-emerald)', percent: 31 },
      { method: 'TRANSFER', count: 62, total: 6640000, color: 'var(--owner-text)', percent: 10 },
    ],
    grossRevenue: 66800000,
    totalOrders: 750,
    avgOrderValue: 89066,
    netProfit: 28056000,
  };
}
