# Server Status Dashboard

A real-time web-based dashboard for monitoring server status using ping connectivity checks. Features a modern, responsive interface with live updates, charts, and server management capabilities.

## Features

- **Real-time Monitoring**: Live server status updates every 5 seconds
- **Interactive Dashboard**: Modern UI with dark theme and responsive design
- **Visual Status Indicators**: Color-coded status indicators (Excellent, Good, Fair, Poor, Down)
- **Response Time Charts**: Live charts showing response time history
- **Server Management**: Add/remove servers dynamically
- **Statistics Overview**: Real-time statistics including uptime percentages
- **Toast Notifications**: User-friendly notifications for actions and status changes
- **WebSocket Support**: Real-time updates without page refresh

## Prerequisites

- Python 3.7+
- pip (Python package installer)
- Network access to ping target servers

## Installation

1. Clone or download the project files to your directory

2. Install required dependencies:
```bash
pip install -r requirements.txt
```

## Usage

1. Start the server:
```bash
python app.py
```

2. Open your web browser and navigate to:
```
http://localhost:5000
```

3. The dashboard will automatically start monitoring the default servers:
   - Google DNS (8.8.8.8)
   - Cloudflare DNS (1.1.1.1)
   - Google (google.com)
   - GitHub (github.com)
   - Stack Overflow (stackoverflow.com)

## Dashboard Features

### Status Indicators
- **Excellent** (Green): < 50ms response time
- **Good** (Blue): 50-100ms response time  
- **Fair** (Yellow): 100-200ms response time
- **Poor** (Orange): > 200ms response time
- **Down** (Red): No response/timeout

### Server Management
- **Add Server**: Click the "Add Server" button to add new servers to monitor
- **Remove Server**: Click the trash icon on any server card to remove it
- **Real-time Updates**: All changes are reflected immediately across all connected clients

### Statistics Panel
- **Online Servers**: Count of servers currently responding
- **Offline Servers**: Count of servers currently down
- **Average Response**: Average response time across all online servers
- **Average Uptime**: Average uptime percentage across all monitored servers

### Response Time Chart
- Real-time line chart showing response times for all monitored servers
- Last 20 data points displayed (approximately 1.5 minutes of history)
- Color-coded lines for each server
- Responsive design that adapts to screen size

## Configuration

### Adding Default Servers
Edit the `servers` list in `app.py`:

```python
servers = [
    {"name": "Your Server", "host": "your-server.com", "description": "Your Description"},
    # Add more servers here
]
```

### Changing Check Interval
Modify the sleep time in the `monitor_servers()` function in `app.py`:

```python
time.sleep(5)  # Change 5 to desired seconds between checks
```

### Customizing Status Thresholds
Modify the `get_status_from_ping()` function in `app.py`:

```python
def get_status_from_ping(ping_time):
    if ping_time is None:
        return "down"
    elif ping_time < 50:    # Adjust these values
        return "excellent"
    elif ping_time < 100:   # as needed
        return "good"
    # ... etc
```

## API Endpoints

The dashboard provides REST API endpoints:

- `GET /api/servers` - Get current server status
- `GET /api/history/<host>` - Get ping history for a specific host
- `POST /api/add_server` - Add a new server to monitor
- `DELETE /api/remove_server/<host>` - Remove a server from monitoring

## Technical Architecture

- **Backend**: Flask with Socket.IO for real-time communication
- **Frontend**: Vanilla JavaScript with Chart.js for visualizations
- **Styling**: Tailwind CSS for responsive design
- **Ping Library**: ping3 for network connectivity testing
- **Real-time Updates**: WebSocket connections for live data

## Browser Compatibility

- Chrome/Chromium 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Security Considerations

- The dashboard runs on all interfaces (0.0.0.0) by default
- For production use, configure proper firewall rules
- Consider adding authentication for production deployments
- The ping functionality requires appropriate network permissions

## Troubleshooting

### Common Issues

1. **Permission Denied Errors**:
   - On Linux/macOS, you may need to run with sudo for ping permissions
   - Alternative: Use `ping3` library which handles permissions

2. **Port Already in Use**:
   - Change the port in `app.py`: `socketio.run(app, port=5001)`

3. **Servers Not Responding**:
   - Check firewall settings
   - Verify network connectivity
   - Some servers may block ICMP ping requests

4. **Chart Not Loading**:
   - Ensure internet connection for CDN resources
   - Check browser console for JavaScript errors

## Development

To modify or extend the dashboard:

1. **Backend modifications**: Edit `app.py`
2. **Frontend styling**: Edit `static/css/style.css` 
3. **Frontend functionality**: Edit `static/js/dashboard.js`
4. **Template changes**: Edit `templates/index.html`

The application uses hot reloading in debug mode, so changes will be reflected automatically.

## License

This project is open source and available under the MIT License.
