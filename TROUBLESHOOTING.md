# Troubleshooting Guide

## SSE Connection Errors

### Error: "Network request failed"

This typically means the frontend cannot reach the backend server.

#### Common Causes & Solutions:

1. **Backend not running**
   ```bash
   # Make sure backend is running
   cd backend
   npm run dev
   ```
   You should see: `🚀 Server running on http://localhost:3000`

2. **Wrong URL configuration**
   - Check `EXPO_PUBLIC_API_URL` in your `.env` file or environment
   - For iOS Simulator: Use `http://localhost:3000`
   - For Android Emulator: Use `http://10.0.2.2:3000`
   - For physical device: Use `http://YOUR_COMPUTER_IP:3000` (e.g., `http://192.168.1.100:3000`)
   
   To find your computer's IP:
   ```bash
   # macOS/Linux
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # Windows
   ipconfig | findstr IPv4
   ```

3. **CORS issues**
   - Check backend `cors` configuration in `backend/src/index.ts`
   - Ensure your frontend URL is allowed

4. **Firewall blocking connections**
   - Make sure your firewall allows connections on port 3000
   - Check if antivirus is blocking localhost connections

### Testing Backend Connection

1. **Test health endpoint**:
   ```bash
   curl http://localhost:3000/health
   ```
   Should return: `{"status":"ok","timestamp":...,"marketOpen":true}`

2. **Test SSE endpoint** (in browser):
   ```javascript
   const eventSource = new EventSource('http://localhost:3000/stream/stocks?symbols=AAPL');
   eventSource.onmessage = (e) => console.log(JSON.parse(e.data));
   ```

3. **Check network logs**:
   - Open React Native Debugger
   - Check Network tab for failed requests
   - Look for CORS or connection errors

### React Native Specific Issues

#### iOS Simulator
- Use `http://localhost:3000` - should work out of the box

#### Android Emulator
- Use `http://10.0.2.2:3000` instead of `localhost`
- This is the special IP that Android emulator uses for host machine

#### Physical Device (iPhone/Android)
- Use your computer's actual IP address
- Both devices must be on the same WiFi network
- Make sure backend binds to `0.0.0.0` (not just `127.0.0.1`)

### Updating Backend to Accept All Connections

If you need to test on a physical device, ensure your backend accepts connections from all interfaces:

In `backend/src/index.ts`, change:
```typescript
app.listen(PORT, '0.0.0.0', () => {
  // ... rest of code
});
```

### Environment Variables

Create `.env` file in `frontend/` directory:
```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Or for physical device:
```
EXPO_PUBLIC_API_URL=http://192.168.1.xxx:3000
```

Then restart Expo: `npm start`

### Debug Mode

Add console logging to see what's happening:
- The SSE client now logs connection attempts
- Check terminal for `[SSE]` prefixed messages
- Look for error messages in the Expo terminal

### Still Having Issues?

1. **Clear cache**:
   ```bash
   # Frontend
   cd frontend
   rm -rf node_modules .expo
   npm install
   npm start -- --clear
   
   # Backend
   cd backend
   rm -rf node_modules dist
   npm install
   ```

2. **Check ports**:
   ```bash
   # See what's using port 3000
   lsof -i :3000
   # Kill if needed
   kill -9 <PID>
   ```

3. **Verify TypeScript compilation**:
   ```bash
   cd backend
   npm run type-check
   ```

