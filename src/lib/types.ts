export type Quote = {
  symbol: string;
  name: string;
  shortName?: string;
  exchange: string;
  currency: string;
  instrumentType: string;
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  dayHigh: number | null;
  dayLow: number | null;
  volume: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketTime: number; // unix seconds of last trade
  marketState: "OPEN" | "CLOSED";
  sparkline: number[];
};

export type Candle = {
  t: number; // unix seconds
  o: number | null;
  h: number | null;
  l: number | null;
  c: number | null;
  v: number | null;
};

export type ChartResponse = {
  symbol: string;
  range: RangeKey;
  currency: string;
  candles: Candle[];
  quote: Quote;
};

export type RangeKey = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "5Y";

export type SearchResult = {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
};

export type Fundamentals = {
  available: boolean;
  reason?: string;
  marketCap: number | null; // absolute in quote currency
  peRatio: number | null;
  eps: number | null;
  dividendYield: number | null;
  beta: number | null;
  industry: string | null;
  website: string | null;
  logo: string | null;
};

export type NewsCategory = "market" | "stocks" | "business" | "economy" | "global" | "company";

export type NewsItem = {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string; // ISO
  image: string | null;
  category: NewsCategory;
};

export type ApiError = { error: string };

export type Holding = {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  buyPrice: number;
  buyDate: string; // yyyy-mm-dd
  addedAt: number;
};

export type WatchItem = {
  symbol: string;
  name: string;
  addedAt: number;
};
