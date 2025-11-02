# Quick Setup Guide

## Prerequisites
- Node.js 18+ installed
- npm or yarn
- Expo CLI: `npm install -g expo-cli`

## Installation Steps

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 3. Start Backend Server
```bash
cd backend
npm run dev
```
Backend will run on `http://localhost:3000`

### 4. Start Frontend App
```bash
cd frontend
npm start
```

Then press:
- `i` for iOS simulator (requires Xcode)
- `a` for Android emulator (requires Android Studio)
- `w` for web browser
- Scan QR code with Expo Go app on your phone

## Environment Variables

### Backend
Create `.env` in `backend/`:
```
PORT=3000
```

### Frontend
Create `.env` in `frontend/`:
```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

For physical devices, replace `localhost` with your computer's IP address:
```
EXPO_PUBLIC_API_URL=http://192.168.1.xxx:3000
```

## Testing the App

1. **Watchlist Screen**: Default stocks (AAPL, GOOGL, MSFT, AMZN) should appear with real-time price updates
2. **Tap any stock** to see details with chart
3. **Order Book tab**: Enter a symbol (e.g., AAPL) to see live bid/ask prices

## Troubleshooting

### SSE Connection Issues
- Ensure backend is running before starting frontend
- Check CORS settings if connecting from a physical device
- Verify `EXPO_PUBLIC_API_URL` matches backend URL

### Module Not Found Errors
- Run `npm install` in both backend and frontend directories
- Clear node_modules and reinstall if issues persist

### Port Already in Use
- Change PORT in backend `.env` file
- Update `EXPO_PUBLIC_API_URL` in frontend `.env`

