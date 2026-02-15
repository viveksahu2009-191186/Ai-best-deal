
export interface Deal {
  itemName: string;
  price: string;
  retailer: string;
  link: string;
  confidence: 'High' | 'Medium' | 'Low';
  description: string;
  currency: string;
}

export interface RetailerTotal {
  retailer: string;
  total: number;
  itemCount: number;
  currency: string;
  itemsFound: string[];
}

export interface SearchResult {
  query: string;
  deals: Deal[];
  sources: { title: string; uri: string }[];
  summary: string;
  retailerTotals?: RetailerTotal[];
}

export interface AppState {
  isSearching: boolean;
  results: SearchResult | null;
  error: string | null;
}
