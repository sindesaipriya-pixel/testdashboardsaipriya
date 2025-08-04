// Dashboard JavaScript for Server Status Monitoring
class ServerDashboard {
    constructor() {
        this.socket = null;
        this.servers = {};
        this.chart = null;
        this.chartData = {};
        this.init();
    }

    init() {
        this.initializeSocket();
        this.setupEventListeners();
        this.initializeChart();
        this.loadInitialData();
    }

    initializeSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.showToast('Connected to monitoring server', 'success');
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.showToast('Disconnected from monitoring server', 'warning');
        });

        this.socket.on('server_update', (data) => {
            this.updateServerData(data);
        });
    }

    setupEventListeners() {
        // Add server modal
        document.getElementById('addServerBtn').addEventListener('click', () => {
            this.showModal();
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('addServerForm').addEventListener('submit', (e) => {
            this.handleAddServer(e);
        });

        // Close modal on outside click
        document.getElementById('addServerModal').addEventListener('click', (e) => {
            if (e.target.id === 'addServerModal') {
                this.hideModal();
            }
        });
    }

    initializeChart() {
        const ctx = document.getElementById('responseChart').getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#9CA3AF'
                        },
                        grid: {
                            color: '#374151'
                        }
                    },
                    y: {
                        ticks: {
                            color: '#9CA3AF'
                        },
                        grid: {
                            color: '#374151'
                        },
                        title: {
                            display: true,
                            text: 'Response Time (ms)',
                            color: '#ffffff'
                        }
                    }
                },
                elements: {
                    point: {
                        radius: 3
                    }
                }
            }
        });
    }

    loadInitialData() {
        fetch('/api/servers')
            .then(response => response.json())
            .then(data => {
                this.updateServerData(data);
            })
            .catch(error => {
                console.error('Error loading initial data:', error);
                this.showToast('Error loading server data', 'error');
            });
    }

    updateServerData(data) {
        this.servers = data;
        this.renderServerCards();
        this.updateStatistics();
        this.updateChart();
    }

    renderServerCards() {
        const serverGrid = document.getElementById('serverGrid');
        serverGrid.innerHTML = '';

        Object.values(this.servers).forEach(server => {
            const card = this.createServerCard(server);
            serverGrid.appendChild(card);
        });
    }

    createServerCard(server) {
        const card = document.createElement('div');
        card.className = 'bg-gray-800 rounded-lg p-6 shadow-lg server-card';
        
        const statusColor = this.getStatusColor(server.status);
        const statusIcon = this.getStatusIcon(server.status);
        const pingDisplay = server.ping_time !== null ? `${server.ping_time}ms` : 'N/A';

        card.innerHTML = `
            <div class="flex items-center justify-between mb-4">
                <div class="flex items-center">
                    <div class="w-4 h-4 rounded-full ${statusColor} mr-3 animate-pulse"></div>
                    <h3 class="text-lg font-semibold text-white">${server.name}</h3>
                </div>
                <div class="flex items-center space-x-2">
                    <i class="${statusIcon} ${statusColor.replace('bg-', 'text-')}"></i>
                    <button onclick="dashboard.removeServer('${server.host}')" class="text-red-400 hover:text-red-300 text-sm">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="space-y-2">
                <div class="flex justify-between">
                    <span class="text-gray-400">Host:</span>
                    <span class="text-white font-mono text-sm">${server.host}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Status:</span>
                    <span class="text-white capitalize">${server.status}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Response:</span>
                    <span class="text-white">${pingDisplay}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Uptime:</span>
                    <span class="text-white">${server.uptime_percentage}%</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-gray-400">Last Check:</span>
                    <span class="text-white text-xs">${this.formatTime(server.last_checked)}</span>
                </div>
            </div>
            ${server.description ? `<p class="text-gray-300 text-sm mt-4 italic">${server.description}</p>` : ''}
        `;

        return card;
    }

    getStatusColor(status) {
        const colors = {
            'excellent': 'bg-green-500',
            'good': 'bg-blue-500',
            'fair': 'bg-yellow-500',
            'poor': 'bg-orange-500',
            'down': 'bg-red-500'
        };
        return colors[status] || 'bg-gray-500';
    }

    getStatusIcon(status) {
        const icons = {
            'excellent': 'fas fa-check-circle',
            'good': 'fas fa-check-circle',
            'fair': 'fas fa-exclamation-triangle',
            'poor': 'fas fa-exclamation-triangle',
            'down': 'fas fa-times-circle'
        };
        return icons[status] || 'fas fa-question-circle';
    }

    updateStatistics() {
        const serverList = Object.values(this.servers);
        const onlineServers = serverList.filter(s => s.status !== 'down');
        const offlineServers = serverList.filter(s => s.status === 'down');
        
        // Calculate average response time
        const validPings = onlineServers.filter(s => s.ping_time !== null);
        const avgResponse = validPings.length > 0 
            ? (validPings.reduce((sum, s) => sum + s.ping_time, 0) / validPings.length).toFixed(1)
            : 0;

        // Calculate average uptime
        const avgUptime = serverList.length > 0
            ? (serverList.reduce((sum, s) => sum + s.uptime_percentage, 0) / serverList.length).toFixed(1)
            : 0;

        document.getElementById('onlineCount').textContent = onlineServers.length;
        document.getElementById('offlineCount').textContent = offlineServers.length;
        document.getElementById('avgResponse').textContent = `${avgResponse}ms`;
        document.getElementById('avgUptime').textContent = `${avgUptime}%`;
    }

    updateChart() {
        const now = new Date();
        const timeLabel = now.toLocaleTimeString();

        // Add new time label
        if (this.chart.data.labels.length >= 20) {
            this.chart.data.labels.shift();
        }
        this.chart.data.labels.push(timeLabel);

        // Update datasets for each server
        Object.values(this.servers).forEach(server => {
            let dataset = this.chart.data.datasets.find(d => d.label === server.name);
            
            if (!dataset) {
                // Create new dataset for this server
                const color = this.getChartColor(server.host);
                dataset = {
                    label: server.name,
                    data: [],
                    borderColor: color,
                    backgroundColor: color + '20',
                    tension: 0.4,
                    fill: false
                };
                this.chart.data.datasets.push(dataset);
            }

            // Add new data point
            if (dataset.data.length >= 20) {
                dataset.data.shift();
            }
            dataset.data.push(server.ping_time || 0);
        });

        this.chart.update('none');
    }

    getChartColor(host) {
        const colors = [
            '#3B82F6', '#10B981', '#F59E0B', '#EF4444', 
            '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'
        ];
        let hash = 0;
        for (let i = 0; i < host.length; i++) {
            hash = host.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    }

    formatTime(timestamp) {
        return new Date(timestamp).toLocaleTimeString();
    }

    showModal() {
        document.getElementById('addServerModal').classList.remove('hidden');
        document.getElementById('addServerModal').classList.add('flex');
    }

    hideModal() {
        document.getElementById('addServerModal').classList.add('hidden');
        document.getElementById('addServerModal').classList.remove('flex');
        document.getElementById('addServerForm').reset();
    }

    handleAddServer(e) {
        e.preventDefault();
        
        const name = document.getElementById('serverName').value;
        const host = document.getElementById('serverHost').value;
        const description = document.getElementById('serverDescription').value;

        fetch('/api/add_server', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, host, description })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                this.showToast('Server added successfully', 'success');
                this.hideModal();
            } else {
                this.showToast('Error adding server', 'error');
            }
        })
        .catch(error => {
            console.error('Error adding server:', error);
            this.showToast('Error adding server', 'error');
        });
    }

    removeServer(host) {
        if (confirm('Are you sure you want to remove this server?')) {
            fetch(`/api/remove_server/${encodeURIComponent(host)}`, {
                method: 'DELETE'
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.showToast('Server removed successfully', 'success');
                    // Remove from chart datasets
                    this.chart.data.datasets = this.chart.data.datasets.filter(
                        d => !Object.values(this.servers).find(s => s.name === d.label && s.host === host)
                    );
                    this.chart.update();
                } else {
                    this.showToast('Error removing server', 'error');
                }
            })
            .catch(error => {
                console.error('Error removing server:', error);
                this.showToast('Error removing server', 'error');
            });
        }
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }
}

// Initialize dashboard when DOM is loaded
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new ServerDashboard();
});