# Real-Time Stock Trading Dashboard

A production-ready React Native (Expo) application with a Node.js backend that demonstrates advanced real-time data streaming, intelligent caching, and performance optimizations.

## 🎯 Features

### Core Functionality
- ✅ **Server-Sent Events (SSE)** for real-time stock price updates
- ✅ **React Query** for intelligent caching with stale-while-revalidate strategy
- ✅ **Auto-reconnection** with exponential backoff
- ✅ **Optimized rendering** with memoization and FlashList
- ✅ **Background refetching** based on data staleness
- ✅ **Memory leak prevention** with proper cleanup

### Screens
1. **Watchlist Screen** - Real-time stock tracking with pull-to-refresh
2. **Stock Details Screen** - Live charts and historical data
3. **Live Order Book** - Real-time bid/ask prices with efficient list rendering

## 📁 Project Structure

```
2cents/
├── backend/
│   ├── src/
│   │   ├── index.ts              # Express server with SSE
│   │   ├── services/
│   │   │   └── stockSimulator.ts # Market data simulator
│   │   └── types/
│   │       └── stock.ts          # TypeScript types
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── app/
    │   ├── _layout.tsx           # Root layout with QueryProvider
    │   ├── (tabs)/
    │   │   ├── _layout.tsx       # Tab navigation
    │   │   ├── index.tsx         # Watchlist screen
    │   │   └── orderbook.tsx     # Order book screen
    │   └── stock/
    │       └── [symbol].tsx      # Stock details screen
    │
    └── src/
        ├── api/
        │   ├── client.ts         # Axios client config
        │   └── stockApi.ts       # API service functions
        ├── components/
        │   ├── StockCard.tsx     # Memoized stock card
        │   └── ConnectionStatus.tsx
        ├── hooks/
        │   ├── useStockSSE.ts    # SSE hook with reconnect logic
        │   └── useStockQueries.ts # React Query hooks
        ├── providers/
        │   └── QueryProvider.tsx # React Query setup
        ├── store/
        │   └── watchlistStore.ts # Zustand store
        └── types/
            └── stock.ts          # Shared TypeScript types
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm/yarn
- Expo CLI (`npm install -g expo-cli`)
- TypeScript

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend server will start on `http://localhost:3000`

**Available Endpoints:**
- `GET /stream/stocks?symbols=AAPL,GOOGL` - SSE endpoint for real-time updates
- `GET /stocks/:symbol/history?days=7` - Stock historical data
- `GET /stocks/:symbol/orderbook` - Order book data
- `GET /portfolio?userId=user123` - Portfolio information
- `GET /health` - Health check

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

Then press:
- `i` for iOS simulator
- `a` for Android emulator
- `w` for web browser

**Note:** Update `EXPO_PUBLIC_API_URL` in `.env` if your backend runs on a different port.

## 🏗️ Architecture

### Backend Architecture

#### Server-Sent Events (SSE)
The backend implements a robust SSE endpoint that:
- Maintains persistent connections per client
- Filters updates based on subscribed symbols
- Implements heartbeat keepalive
- Handles graceful disconnection
- Broadcasts updates to all connected clients

#### Stock Simulator
The `StockSimulator` service:
- Generates realistic price movements with volatility
- Simulates market hours (higher volatility during trading hours)
- Maintains version numbers for conflict resolution
- Updates order books with bid/ask prices

### Frontend Architecture

#### React Query Caching Strategy
```typescript
staleTime: 1 minute      // Data considered fresh
gcTime: 5 minutes         // Cache garbage collection
refetchOnWindowFocus: false
refetchOnReconnect: true
```

**Features:**
- Stale-while-revalidate pattern
- Automatic background refetching
- Query deduplication
- Structural sharing (prevents unnecessary re-renders)
- Prefetching for related data

#### SSE Integration
The `useStockSSE` hook provides:
- Multi-stock subscription
- Connection state management
- Exponential backoff reconnection (max 10 attempts)
- React Query cache integration
- Proper cleanup on unmount
- **Cross-platform support**: Uses native `EventSource` on web, custom `SSEClient` (fetch-based) on React Native

#### Performance Optimizations

1. **Memoization**
   - `React.memo` for StockCard with custom comparison
   - `useMemo` for computed values (sorted lists, chart data)
   - `useCallback` for event handlers

2. **Efficient Rendering**
   - FlashList for order book (better than FlatList)
   - Custom comparison functions to prevent unnecessary re-renders
   - Throttled updates where appropriate

3. **Memory Management**
   - EventSource cleanup on unmount
   - Timeout cleanup
   - Query cache garbage collection

## 🔧 Key Implementation Details

### SSE Auto-Reconnect Logic

```typescript
// Exponential backoff: 1s, 2s, 4s, 8s, ..., max 30s
const delay = INITIAL_RECONNECT_DELAY * Math.pow(2, attempt);
const cappedDelay = Math.min(delay, MAX_RECONNECT_DELAY);
```

### React Query Cache Updates

When SSE updates arrive:
1. Update individual stock cache: `queryClient.setQueryData(['stock', symbol], data)`
2. Update list cache: `queryClient.setQueriesData(['stocks'], updatedList)`
3. Invalidate related queries to trigger refetch if needed

### Conflict Resolution

Each stock update includes a `version` number. The frontend can compare versions to:
- Detect stale data
- Show conflict warnings
- Merge updates intelligently

## 📊 Data Flow

```
Backend (StockSimulator)
  ↓ (updates every 1s)
SSE Broadcast
  ↓ (filters by symbols)
useStockSSE Hook
  ↓ (updates cache)
React Query Cache
  ↓ (triggers re-render)
UI Components (memoized)
```

## 🎨 UI Components

### StockCard
- Memoized component with custom comparison
- Displays symbol, price, change %, volume
- Color-coded (green/red) for positive/negative changes

### ConnectionStatus
- Visual indicator for SSE connection state
- Clickable to manually reconnect

### OrderBookScreen
- FlashList for efficient rendering
- Separate sections for bids/asks
- Real-time updates via React Query polling

## 🧪 Testing Considerations

### Memory Leak Prevention
- All EventSource connections are cleaned up
- Timers/intervals are cleared
- React Query garbage collects old cache entries

### Error Handling
- Network errors trigger reconnect logic
- Failed queries show error states
- SSE errors call optional `onError` callback

## 🚦 Next Steps / Enhancements

### Potential Improvements
1. **Offline Support**
   - Queue mutations offline
   - Replay on reconnect
   - Conflict resolution workflow

2. **Advanced Features**
   - Collaborative watchlist (multi-user sync)
   - CRDT implementation
   - Presence indicators

3. **Performance**
   - WebSocket fallback for better mobile support
   - Data compression
   - Virtual scrolling optimizations

4. **Monitoring**
   - Error tracking (Sentry integration)
   - Performance metrics
   - Analytics

## 📝 Environment Variables

### Backend
```env
PORT=3000
```

### Frontend
```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

## 🔒 Security Considerations

- CORS is currently open (`origin: '*'`) - restrict in production
- No authentication implemented - add JWT/OAuth
- Input validation needed for symbol parameters
- Rate limiting recommended for production

## 📄 License

ISC

## 👨‍💻 Development Notes

### TypeScript
- Strict mode enabled
- Shared types between frontend/backend
- Full type safety

### Code Quality
- ESLint/Prettier recommended
- Consistent naming conventions
- Comprehensive comments

---

**Built with:** React Native (Expo), TypeScript, Node.js, Express, React Query, Zustand, FlashList

