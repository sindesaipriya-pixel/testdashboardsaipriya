from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import ping3
import threading
import time
import json
from datetime import datetime, timedelta
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Server configuration
servers = [
    {"name": "Google DNS", "host": "8.8.8.8", "description": "Primary DNS Server"},
    {"name": "Cloudflare DNS", "host": "1.1.1.1", "description": "Secondary DNS Server"},
    {"name": "Google", "host": "google.com", "description": "Search Engine"},
    {"name": "GitHub", "host": "github.com", "description": "Code Repository"},
    {"name": "Stack Overflow", "host": "stackoverflow.com", "description": "Developer Community"}
]

# Store ping history (in production, use a database)
ping_history = {}
server_status = {}

def ping_server(host):
    """Ping a server and return response time in ms"""
    try:
        # Set timeout to 3 seconds
        response_time = ping3.ping(host, timeout=3)
        if response_time is not None:
            return round(response_time * 1000, 2)  # Convert to ms
        else:
            return None
    except Exception as e:
        print(f"Error pinging {host}: {e}")
        return None

def get_status_from_ping(ping_time):
    """Determine status based on ping time"""
    if ping_time is None:
        return "down"
    elif ping_time < 50:
        return "excellent"
    elif ping_time < 100:
        return "good"
    elif ping_time < 200:
        return "fair"
    else:
        return "poor"

def monitor_servers():
    """Background thread to continuously monitor servers"""
    while True:
        current_time = datetime.now()
        
        for server in servers:
            host = server['host']
            ping_time = ping_server(host)
            status = get_status_from_ping(ping_time)
            
            # Update current status
            server_status[host] = {
                'name': server['name'],
                'host': host,
                'description': server['description'],
                'ping_time': ping_time,
                'status': status,
                'last_checked': current_time.isoformat(),
                'uptime_percentage': calculate_uptime(host)
            }
            
            # Store history
            if host not in ping_history:
                ping_history[host] = []
            
            ping_history[host].append({
                'timestamp': current_time.isoformat(),
                'ping_time': ping_time,
                'status': status
            })
            
            # Keep only last 100 entries per server
            if len(ping_history[host]) > 100:
                ping_history[host] = ping_history[host][-100:]
        
        # Emit real-time updates to connected clients
        socketio.emit('server_update', server_status)
        
        # Wait 5 seconds before next check
        time.sleep(5)

def calculate_uptime(host):
    """Calculate uptime percentage for the last 24 hours"""
    if host not in ping_history or not ping_history[host]:
        return 0
    
    recent_pings = ping_history[host][-50:]  # Last 50 pings (approx 4 minutes)
    if not recent_pings:
        return 0
    
    successful_pings = sum(1 for ping in recent_pings if ping['ping_time'] is not None)
    return round((successful_pings / len(recent_pings)) * 100, 1)

@app.route('/')
def index():
    """Serve the dashboard"""
    return render_template('index.html')

@app.route('/api/servers')
def api_servers():
    """Get current server status"""
    return jsonify(server_status)

@app.route('/api/history/<host>')
def api_history(host):
    """Get ping history for a specific host"""
    return jsonify(ping_history.get(host, []))

@app.route('/api/add_server', methods=['POST'])
def add_server():
    """Add a new server to monitor"""
    data = request.get_json()
    new_server = {
        "name": data.get('name'),
        "host": data.get('host'),
        "description": data.get('description', '')
    }
    servers.append(new_server)
    return jsonify({"success": True, "message": "Server added successfully"})

@app.route('/api/remove_server/<host>', methods=['DELETE'])
def remove_server(host):
    """Remove a server from monitoring"""
    global servers
    servers = [s for s in servers if s['host'] != host]
    if host in server_status:
        del server_status[host]
    if host in ping_history:
        del ping_history[host]
    return jsonify({"success": True, "message": "Server removed successfully"})

@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    print('Client connected')
    emit('server_update', server_status)

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    print('Client disconnected')

if __name__ == '__main__':
    # Start monitoring thread
    monitor_thread = threading.Thread(target=monitor_servers, daemon=True)
    monitor_thread.start()
    
    # Run the app
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)