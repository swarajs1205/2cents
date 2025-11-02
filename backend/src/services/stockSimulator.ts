/**
 * Stock market data simulator
 * Generates realistic stock price movements with volatility
 */

import { StockPrice, OrderBook, OrderBookEntry } from '../types/stock';

export class StockSimulator {
  private stocks: Map<string, StockPrice> = new Map();
  private orderBooks: Map<string, OrderBook> = new Map();
  private versionMap: Map<string, number> = new Map();

  constructor() {
    // Initialize with popular stocks
    const initialStocks = [
      { symbol: 'AAPL', basePrice: 175.50 },
      { symbol: 'GOOGL', basePrice: 138.20 },
      { symbol: 'MSFT', basePrice: 378.85 },
      { symbol: 'AMZN', basePrice: 145.95 },
      { symbol: 'TSLA', basePrice: 248.50 },
      { symbol: 'NVDA', basePrice: 495.20 },
      { symbol: 'META', basePrice: 485.10 },
      { symbol: 'NFLX', basePrice: 492.65 },
    ];

    initialStocks.forEach(({ symbol, basePrice }) => {
      this.stocks.set(symbol, {
        symbol,
        price: basePrice,
        change: 0,
        changePercent: 0,
        volume: Math.floor(Math.random() * 1000000) + 500000,
        timestamp: Date.now(),
        version: 1,
      });
      this.versionMap.set(symbol, 1);
      this.initializeOrderBook(symbol, basePrice);
    });
  }

  private initializeOrderBook(symbol: string, basePrice: number): void {
    const bids: OrderBookEntry[] = [];
    const asks: OrderBookEntry[] = [];

    // Generate 20 bid levels (below current price)
    for (let i = 20; i > 0; i--) {
      const price = basePrice * (1 - (i * 0.001));
      const quantity = Math.floor(Math.random() * 5000) + 100;
      bids.push({ price: Number(price.toFixed(2)), quantity });
    }

    // Generate 20 ask levels (above current price)
    for (let i = 1; i <= 20; i++) {
      const price = basePrice * (1 + (i * 0.001));
      const quantity = Math.floor(Math.random() * 5000) + 100;
      asks.push({ price: Number(price.toFixed(2)), quantity });
    }

    this.orderBooks.set(symbol, {
      symbol,
      bids: bids.sort((a, b) => b.price - a.price), // Highest bid first
      asks: asks.sort((a, b) => a.price - b.price), // Lowest ask first
      timestamp: Date.now(),
    });
  }

  /**
   * Update stock prices with realistic volatility
   */
  updateStock(symbol: string): StockPrice | null {
    const current = this.stocks.get(symbol);
    if (!current) return null;

    // Calculate volatility based on market hours simulation
    const volatility = this.getVolatility();
    
    // Random walk with momentum
    const randomChange = (Math.random() - 0.5) * volatility * current.price;
    const newPrice = Math.max(0.01, current.price + randomChange);
    
    const change = newPrice - current.price;
    const changePercent = (change / current.price) * 100;

    const version = (this.versionMap.get(symbol) || 0) + 1;
    this.versionMap.set(symbol, version);

    const updated: StockPrice = {
      symbol,
      price: Number(newPrice.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      volume: current.volume + Math.floor(Math.random() * 10000),
      timestamp: Date.now(),
      version,
    };

    this.stocks.set(symbol, updated);
    this.updateOrderBook(symbol, newPrice);

    return updated;
  }

  private updateOrderBook(symbol: string, newPrice: number): void {
    const orderBook = this.orderBooks.get(symbol);
    if (!orderBook) return;

    // Randomly update some bid/ask levels
    const updateProbability = 0.3;

    // Update bids (sometimes)
    orderBook.bids = orderBook.bids.map(bid => {
      if (Math.random() < updateProbability) {
        const adjustment = (Math.random() - 0.5) * 0.01;
        return {
          price: Number((bid.price + adjustment).toFixed(2)),
          quantity: Math.max(10, bid.quantity + Math.floor((Math.random() - 0.5) * 100)),
        };
      }
      return bid;
    }).filter(bid => bid.price < newPrice * 1.01); // Remove bids too far from price

    // Update asks (sometimes)
    orderBook.asks = orderBook.asks.map(ask => {
      if (Math.random() < updateProbability) {
        const adjustment = (Math.random() - 0.5) * 0.01;
        return {
          price: Number((ask.price + adjustment).toFixed(2)),
          quantity: Math.max(10, ask.quantity + Math.floor((Math.random() - 0.5) * 100)),
        };
      }
      return ask;
    }).filter(ask => ask.price > newPrice * 0.99); // Remove asks too far from price

    // Ensure we have enough levels
    if (orderBook.bids.length < 10) {
      for (let i = orderBook.bids.length; i < 20; i++) {
        const price = newPrice * (1 - ((i + 1) * 0.001));
        orderBook.bids.push({
          price: Number(price.toFixed(2)),
          quantity: Math.floor(Math.random() * 5000) + 100,
        });
      }
    }

    if (orderBook.asks.length < 10) {
      for (let i = orderBook.asks.length; i < 20; i++) {
        const price = newPrice * (1 + ((i + 1) * 0.001));
        orderBook.asks.push({
          price: Number(price.toFixed(2)),
          quantity: Math.floor(Math.random() * 5000) + 100,
        });
      }
    }

    orderBook.bids.sort((a, b) => b.price - a.price);
    orderBook.asks.sort((a, b) => a.price - b.price);
    orderBook.timestamp = Date.now();

    this.orderBooks.set(symbol, orderBook);
  }

  /**
   * Simulate market hours volatility (higher during market hours)
   */
  private getVolatility(): number {
    const hour = new Date().getHours();
    // Simulate higher volatility during 9:30 AM - 4:00 PM EST
    const isMarketHours = hour >= 9 && hour < 16;
    return isMarketHours ? 0.002 : 0.0005; // 0.2% vs 0.05% volatility
  }

  getStock(symbol: string): StockPrice | null {
    return this.stocks.get(symbol) || null;
  }

  getAllStocks(): StockPrice[] {
    return Array.from(this.stocks.values());
  }

  getStocks(symbols: string[]): StockPrice[] {
    return symbols
      .map(symbol => this.stocks.get(symbol))
      .filter((stock): stock is StockPrice => stock !== undefined);
  }

  getOrderBook(symbol: string): OrderBook | null {
    return this.orderBooks.get(symbol) || null;
  }

  /**
   * Check if market is open (simplified - always returns true for demo)
   */
  isMarketOpen(): boolean {
    return true; // Always open for demo purposes
  }
}

