export type IndexDef = { symbol: string; name: string; region: "IN" | "US"; shortName: string };

export const INDICES: IndexDef[] = [
  { symbol: "^NSEI", name: "NIFTY 50", shortName: "NIFTY", region: "IN" },
  { symbol: "^BSESN", name: "S&P BSE SENSEX", shortName: "SENSEX", region: "IN" },
  { symbol: "^IXIC", name: "NASDAQ Composite", shortName: "NASDAQ", region: "US" },
  { symbol: "^GSPC", name: "S&P 500", shortName: "S&P 500", region: "US" },
];

export const EXTRA_INDICES: IndexDef[] = [
  { symbol: "^NSEBANK", name: "NIFTY Bank", shortName: "BANKNIFTY", region: "IN" },
  { symbol: "^CNXIT", name: "NIFTY IT", shortName: "NIFTY IT", region: "IN" },
];

export type StockDef = { symbol: string; name: string; sector: string; domain?: string };

/** NIFTY 50 universe used for movers / explore. Symbols that stop resolving are filtered out at runtime. */
export const NIFTY50: StockDef[] = [
  { symbol: "RELIANCE.NS", name: "Reliance Industries", sector: "Energy", domain: "ril.com" },
  { symbol: "TCS.NS", name: "Tata Consultancy Services", sector: "IT", domain: "tcs.com" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", sector: "Financials", domain: "hdfcbank.com" },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank", sector: "Financials", domain: "icicibank.com" },
  { symbol: "INFY.NS", name: "Infosys", sector: "IT", domain: "infosys.com" },
  { symbol: "BHARTIARTL.NS", name: "Bharti Airtel", sector: "Telecom", domain: "airtel.in" },
  { symbol: "ITC.NS", name: "ITC", sector: "FMCG", domain: "itcportal.com" },
  { symbol: "SBIN.NS", name: "State Bank of India", sector: "Financials", domain: "sbi.co.in" },
  { symbol: "LT.NS", name: "Larsen & Toubro", sector: "Industrials", domain: "larsentoubro.com" },
  { symbol: "HINDUNILVR.NS", name: "Hindustan Unilever", sector: "FMCG", domain: "hul.co.in" },
  { symbol: "KOTAKBANK.NS", name: "Kotak Mahindra Bank", sector: "Financials", domain: "kotak.com" },
  { symbol: "AXISBANK.NS", name: "Axis Bank", sector: "Financials", domain: "axisbank.com" },
  { symbol: "BAJFINANCE.NS", name: "Bajaj Finance", sector: "Financials", domain: "bajajfinserv.in" },
  { symbol: "MARUTI.NS", name: "Maruti Suzuki", sector: "Auto", domain: "marutisuzuki.com" },
  { symbol: "SUNPHARMA.NS", name: "Sun Pharmaceutical", sector: "Healthcare", domain: "sunpharma.com" },
  { symbol: "HCLTECH.NS", name: "HCL Technologies", sector: "IT", domain: "hcltech.com" },
  { symbol: "M&M.NS", name: "Mahindra & Mahindra", sector: "Auto", domain: "mahindra.com" },
  { symbol: "TITAN.NS", name: "Titan Company", sector: "Consumer", domain: "titancompany.in" },
  { symbol: "ULTRACEMCO.NS", name: "UltraTech Cement", sector: "Materials", domain: "ultratechcement.com" },
  { symbol: "ASIANPAINT.NS", name: "Asian Paints", sector: "Materials", domain: "asianpaints.com" },
  { symbol: "NTPC.NS", name: "NTPC", sector: "Utilities", domain: "ntpc.co.in" },
  { symbol: "POWERGRID.NS", name: "Power Grid Corp", sector: "Utilities", domain: "powergrid.in" },
  { symbol: "ONGC.NS", name: "Oil & Natural Gas Corp", sector: "Energy", domain: "ongcindia.com" },
  { symbol: "TATASTEEL.NS", name: "Tata Steel", sector: "Materials", domain: "tatasteel.com" },
  { symbol: "WIPRO.NS", name: "Wipro", sector: "IT", domain: "wipro.com" },
  { symbol: "NESTLEIND.NS", name: "Nestle India", sector: "FMCG", domain: "nestle.in" },
  { symbol: "ADANIENT.NS", name: "Adani Enterprises", sector: "Industrials", domain: "adanienterprises.com" },
  { symbol: "ADANIPORTS.NS", name: "Adani Ports & SEZ", sector: "Industrials", domain: "adaniports.com" },
  { symbol: "JSWSTEEL.NS", name: "JSW Steel", sector: "Materials", domain: "jswsteel.in" },
  { symbol: "COALINDIA.NS", name: "Coal India", sector: "Energy", domain: "coalindia.in" },
  { symbol: "BAJAJFINSV.NS", name: "Bajaj Finserv", sector: "Financials", domain: "bajajfinserv.in" },
  { symbol: "TECHM.NS", name: "Tech Mahindra", sector: "IT", domain: "techmahindra.com" },
  { symbol: "GRASIM.NS", name: "Grasim Industries", sector: "Materials", domain: "grasim.com" },
  { symbol: "HINDALCO.NS", name: "Hindalco Industries", sector: "Materials", domain: "hindalco.com" },
  { symbol: "CIPLA.NS", name: "Cipla", sector: "Healthcare", domain: "cipla.com" },
  { symbol: "DRREDDY.NS", name: "Dr. Reddy's Laboratories", sector: "Healthcare", domain: "drreddys.com" },
  { symbol: "BAJAJ-AUTO.NS", name: "Bajaj Auto", sector: "Auto", domain: "bajajauto.com" },
  { symbol: "EICHERMOT.NS", name: "Eicher Motors", sector: "Auto", domain: "eicher.in" },
  { symbol: "HEROMOTOCO.NS", name: "Hero MotoCorp", sector: "Auto", domain: "heromotocorp.com" },
  { symbol: "APOLLOHOSP.NS", name: "Apollo Hospitals", sector: "Healthcare", domain: "apollohospitals.com" },
  { symbol: "BRITANNIA.NS", name: "Britannia Industries", sector: "FMCG", domain: "britannia.co.in" },
  { symbol: "TATACONSUM.NS", name: "Tata Consumer Products", sector: "FMCG", domain: "tataconsumer.com" },
  { symbol: "SBILIFE.NS", name: "SBI Life Insurance", sector: "Financials", domain: "sbilife.co.in" },
  { symbol: "HDFCLIFE.NS", name: "HDFC Life Insurance", sector: "Financials", domain: "hdfclife.com" },
  { symbol: "INDUSINDBK.NS", name: "IndusInd Bank", sector: "Financials", domain: "indusind.com" },
  { symbol: "SHRIRAMFIN.NS", name: "Shriram Finance", sector: "Financials", domain: "shriramfinance.in" },
  { symbol: "TRENT.NS", name: "Trent", sector: "Consumer", domain: "trentlimited.com" },
  { symbol: "BEL.NS", name: "Bharat Electronics", sector: "Industrials", domain: "bel-india.in" },
  { symbol: "ETERNAL.NS", name: "Eternal (Zomato)", sector: "Consumer", domain: "zomato.com" },
  { symbol: "JIOFIN.NS", name: "Jio Financial Services", sector: "Financials", domain: "jiofinance.com" },
  { symbol: "TMPV.NS", name: "Tata Motors Passenger Vehicles", sector: "Auto", domain: "tatamotors.com" },
];

const domainMap = new Map(NIFTY50.map((s) => [s.symbol, s.domain]));
const nameMap = new Map(NIFTY50.map((s) => [s.symbol, s.name]));
const indexMap = new Map([...INDICES, ...EXTRA_INDICES].map((i) => [i.symbol, i]));

export function domainFor(symbol: string): string | undefined {
  return domainMap.get(symbol);
}

export function knownName(symbol: string): string | undefined {
  return nameMap.get(symbol) ?? indexMap.get(symbol)?.name;
}

export function indexDef(symbol: string): IndexDef | undefined {
  return indexMap.get(symbol);
}

/** "RELIANCE.NS" -> "RELIANCE", "^NSEI" -> "NIFTY 50" */
export function displayTicker(symbol: string): string {
  const idx = indexMap.get(symbol);
  if (idx) return idx.shortName;
  return symbol.replace(/\.(NS|BO)$/i, "");
}

export function exchangeLabel(symbol: string, fallback?: string): string {
  if (symbol.endsWith(".NS")) return "NSE";
  if (symbol.endsWith(".BO")) return "BSE";
  return fallback || "";
}
