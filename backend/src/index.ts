/**
 * Express server with SSE support for real-time stock trading dashboard
 */

import express, { Request, Response } from 'express';
import cors from 'cors';
import compression from 'compression';
import { StockSimulator } from './services/stockSimulator';
import { StockPrice, StockHistory, Portfolio } from './types/stock';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: '*', // In production, specify allowed origins
  credentials: true,
}));
app.use(compression());
app.use(express.json());

// Initialize stock simulator
const stockSimulator = new StockSimulator();

// Store active SSE connections per client
interface SSEConnection {
  res: Response;
  symbols: Set<string>;
  lastEventId: number;
  heartbeatInterval: NodeJS.Timeout;
}

const connections = new Map<string, SSEConnection>();
let eventIdCounter = 0;

/**
 * SSE endpoint for real-time stock updates
 * GET /stream/stocks?symbols=AAPL,GOOGL,MSFT
 */
app.get('/stream/stocks', (req: Request, res: Response) => {
  const symbols = req.query.symbols 
    ? (req.query.symbols as string).split(',').filter(Boolean)
    : [];

  if (symbols.length === 0) {
    return res.status(400).json({ error: 'At least one symbol is required' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Create connection tracking
  const connectionId = `${Date.now()}-${Math.random()}`;
  const connection: SSEConnection = {
    symbols: new Set(symbols),
    lastEventId: 0,
  };
  connections.set(connectionId, connection);

  // Send initial connection confirmation
  res.write(`data: ${JSON.stringify({
    type: 'connected',
    message: 'SSE connection established',
    symbols: Array.from(connection.symbols),
    timestamp: Date.now(),
  })}\n\n`);

  // Send initial stock data
  const initialStocks = stockSimulator.getStocks(Array.from(connection.symbols));
  if (initialStocks.length > 0) {
    eventIdCounter++;
    connection.lastEventId = eventIdCounter;
    res.write(`id: ${eventIdCounter}\n`);
    res.write(`data: ${JSON.stringify({
      type: 'initial',
      data: initialStocks,
      timestamp: Date.now(),
    })}\n\n`);
  }

  // Keep connection alive with heartbeats
  const heartbeatInterval = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch (error) {
      clearInterval(heartbeatInterval);
      connections.delete(connectionId);
    }
  }, 30000); // Every 30 seconds

  // Handle client disconnect
  req.on('close', () => {
    clearInterval(heartbeatInterval);
    connections.delete(connectionId);
  });

  // Store connection with response object for broadcasting
  connection.heartbeatInterval = heartbeatInterval;
  connections.set(connectionId, {
    res,
    symbols: connection.symbols,
    lastEventId: connection.lastEventId,
    heartbeatInterval,
  });
});

/**
 * Broadcast stock updates to all connected clients
 * This would be called by a periodic updater or event emitter
 */
function broadcastStockUpdate(stocks: StockPrice[]): void {
  if (connections.size === 0) return;
  
  eventIdCounter++;
  
  connections.forEach((connection, connectionId) => {
    // Filter stocks that this connection cares about
    const relevantStocks = stocks.filter(stock => 
      connection.symbols.has(stock.symbol)
    );

    if (relevantStocks.length > 0) {
      try {
        connection.lastEventId = eventIdCounter;
        connection.res.write(`id: ${eventIdCounter}\n`);
        connection.res.write(`data: ${JSON.stringify({
          type: 'update',
          data: relevantStocks,
          timestamp: Date.now(),
        })}\n\n`);
      } catch (error) {
        // Connection closed, remove it
        clearInterval(connection.heartbeatInterval);
        connections.delete(connectionId);
      }
    }
  });
}

/**
 * Stock update interval - simulates real-time market updates
 */
const UPDATE_INTERVAL = 1000; // Update every second

setInterval(() => {
  // Update all tracked stocks
  const allSymbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX'];
  const updatedStocks: StockPrice[] = [];

  allSymbols.forEach(symbol => {
    const updated = stockSimulator.updateStock(symbol);
    if (updated) {
      updatedStocks.push(updated);
    }
  });

  // Broadcast to all connections
  if (updatedStocks.length > 0) {
    broadcastStockUpdate(updatedStocks);
  }
}, UPDATE_INTERVAL);

/**
 * REST endpoint: Get stock history
 * GET /stocks/:symbol/history?days=7
 */
app.get('/stocks/:symbol/history', (req: Request, res: Response) => {
  const symbol = req.params.symbol.toUpperCase();
  const days = parseInt(req.query.days as string) || 7;
  
  const currentStock = stockSimulator.getStock(symbol);
  if (!currentStock) {
    return res.status(404).json({ error: `Stock ${symbol} not found` });
  }

  // Generate historical data
  const history: StockHistory = {
    symbol,
    data: [],
  };

  const now = Date.now();
  const basePrice = currentStock.price;
  
  // Generate hourly data points for the requested days
  const hours = days * 24;
  for (let i = hours; i >= 0; i--) {
    const timestamp = now - (i * 60 * 60 * 1000);
    // Simulate price movement over time
    const priceVariation = (Math.random() - 0.5) * 0.1 * basePrice;
    const price = Math.max(0.01, basePrice + priceVariation);
    
    history.data.push({
      timestamp,
      price: Number(price.toFixed(2)),
      volume: Math.floor(Math.random() * 100000) + 10000,
    });
  }

  // Set cache headers
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.setHeader('ETag', `"${symbol}-${days}-${Date.now()}"`);
  
  res.json(history);
});

/**
 * REST endpoint: Get order book for a stock
 * GET /stocks/:symbol/orderbook
 */
app.get('/stocks/:symbol/orderbook', (req: Request, res: Response) => {
  const symbol = req.params.symbol.toUpperCase();
  
  const orderBook = stockSimulator.getOrderBook(symbol);
  if (!orderBook) {
    return res.status(404).json({ error: `Order book for ${symbol} not found` });
  }

  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.json(orderBook);
});

/**
 * REST endpoint: Get portfolio
 * GET /portfolio?userId=user123
 */
app.get('/portfolio', (req: Request, res: Response) => {
  const userId = req.query.userId as string || 'default';
  
  // Generate mock portfolio
  const holdings = [
    { symbol: 'AAPL', shares: 10, avgPrice: 170.00 },
    { symbol: 'GOOGL', shares: 5, avgPrice: 135.00 },
    { symbol: 'MSFT', shares: 8, avgPrice: 375.00 },
  ];

  let totalValue = 0;
  const cash = 5000.00;

  holdings.forEach(holding => {
    const currentStock = stockSimulator.getStock(holding.symbol);
    if (currentStock) {
      totalValue += currentStock.price * holding.shares;
    }
  });

  const portfolio: Portfolio = {
    userId,
    holdings,
    totalValue: Number(totalValue.toFixed(2)),
    cash,
  };

  res.setHeader('Cache-Control', 'private, max-age=30');
  res.json(portfolio);
});

/**
 * Health check endpoint
 */
app.get('/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: Date.now(),
    marketOpen: stockSimulator.isMarketOpen(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 SSE endpoint: http://localhost:${PORT}/stream/stocks`);
  console.log(`📈 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  connections.clear();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  connections.clear();
  process.exit(0);
});

