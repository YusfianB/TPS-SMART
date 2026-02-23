// Data untuk titik pengumpulan sampah dengan koordinat real Bangkalan, Madura
const wastePoints = [
    { id: 1, name: 'Alun-Alun Bangkalan', capacity: 85, lat: -7.0456, lng: 112.7519, status: 'warning' },
    { id: 2, name: 'Pasar Bangkalan', capacity: 45, lat: -7.0505, lng: 112.7480, status: 'normal' },
    { id: 3, name: 'Terminal Bangkalan', capacity: 95, lat: -7.0400, lng: 112.7550, status: 'critical' },
    { id: 4, name: 'Pelabuhan Kamal', capacity: 60, lat: -7.1670, lng: 112.7221, status: 'normal' },
    { id: 5, name: 'Kampus UTM', capacity: 92, lat: -7.0300, lng: 112.7200, status: 'critical' },
    { id: 6, name: 'Pantai Siring Kemuning', capacity: 75, lat: -7.0100, lng: 112.7800, status: 'warning' }
];

// Variabel global untuk map
let map;
let markers = [];
let currentTileLayer;
let mapLayers = {
    street: null,
    satellite: null
};
let currentLayerType = 'street';

// Data notifikasi
const notifications = [
    {
        id: 1,
        type: 'critical',
        title: 'Peringatan Kritis: Terminal Bangkalan',
        message: 'Titik pengumpulan sampah telah mencapai kapasitas 95%. Perlu perhatian segera.',
        time: '5 menit yang lalu'
    },
    {
        id: 2,
        type: 'critical',
        title: 'Peringatan Kritis: Kampus UTM',
        message: 'Titik pengumpulan sampah telah mencapai kapasitas 92%. Pengumpulan telah dijadwalkan.',
        time: '15 menit yang lalu'
    },
    {
        id: 3,
        type: 'warning',
        title: 'Peringatan: Alun-Alun Bangkalan',
        message: 'Titik pengumpulan sampah mendekati kapasitas penuh di 85%.',
        time: '1 jam yang lalu'
    },
    {
        id: 4,
        type: 'warning',
        title: 'Peringatan: Pantai Siring Kemuning',
        message: 'Titik pengumpulan sampah mencapai 75% kapasitas.',
        time: '2 jam yang lalu'
    }
];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initNotifications();
    initReportForm();
    // initMap(); // Disabled - using fake map placeholder
});

// Initialize notifications
function initNotifications() {
    const notificationList = document.getElementById('notificationList');
    
    if (notifications.length === 0) {
        notificationList.innerHTML = `
            <div class="notification-card">
                <i class="fas fa-check-circle notification-icon" style="color: var(--success);"></i>
                <div class="notification-content">
                    <div class="notification-title">Semua Bersih!</div>
                    <p class="notification-text">Tidak ada notifikasi kritis saat ini.</p>
                </div>
            </div>
        `;
        return;
    }

    notificationList.innerHTML = '';
    notifications.forEach(notification => {
        const notificationCard = createNotificationCard(notification);
        notificationList.appendChild(notificationCard);
    });
}

// Create notification card element
function createNotificationCard(notification) {
    const card = document.createElement('div');
    card.className = `notification-card ${notification.type}`;
    
    const iconClass = notification.type === 'critical' 
        ? 'fa-exclamation-circle' 
        : 'fa-exclamation-triangle';
    
    card.innerHTML = `
        <i class="fas ${iconClass} notification-icon ${notification.type}"></i>
        <div class="notification-content">
            <div class="notification-title">${notification.title}</div>
            <p class="notification-text">${notification.message}</p>
            <div class="notification-time">
                <i class="far fa-clock"></i> ${notification.time}
            </div>
        </div>
    `;
    
    return card;
}

// Initialize report form
function initReportForm() {
    const reportForm = document.getElementById('reportForm');
    
    reportForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Get form data
        const formData = {
            location: document.getElementById('location').value,
            wasteType: document.getElementById('wasteType').value,
            capacity: document.getElementById('capacity').value,
            description: document.getElementById('description').value,
            timestamp: new Date().toISOString()
        };
        
        // Simulate form submission
        submitReport(formData);
    });
}

// Submit report function
function submitReport(data) {
    console.log('Report submitted:', data);
    
    // Show success modal
    showModal();
    
    // Reset form
    document.getElementById('reportForm').reset();
    
    // Tambahkan marker baru ke peta
    addNewMarkerFromForm(data);
    
    // Tambahkan notifikasi baru
    const newNotification = {
        id: notifications.length + 1,
        type: data.capacity === 'critical' ? 'critical' : 'warning',
        title: `Laporan Baru: ${data.location}`,
        message: `Titik sampah ${data.wasteType} baru telah dilaporkan dengan tingkat kapasitas ${data.capacity}.`,
        time: 'Baru saja'
    };
    
    notifications.unshift(newNotification);
    
    // Refresh notifications
    setTimeout(() => {
        initNotifications();
    }, 1000);
}

// Show success modal
function showModal() {
    const modal = document.getElementById('successModal');
    modal.classList.add('active');
}

// Close modal
function closeModal() {
    const modal = document.getElementById('successModal');
    modal.classList.remove('active');
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    const modal = document.getElementById('successModal');
    if (e.target === modal) {
        closeModal();
    }
});

// Scroll to report section
function scrollToReport() {
    const reportSection = document.getElementById('report');
    reportSection.scrollIntoView({ behavior: 'smooth' });
}

// Initialize Leaflet Map
function initMap() {
    try {
        // Check if Leaflet is loaded
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded');
            document.getElementById('map').innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #e74c3c;"><p><i class="fas fa-exclamation-triangle"></i> Maps sedang dimuat...</p></div>';
            return;
        }

        // Inisialisasi peta dengan pusat di Bangkalan, Madura
        map = L.map('map', {
            center: [-7.0456, 112.7519],
            zoom: 13,
            scrollWheelZoom: true,
            dragging: true,
            zoomControl: true
        });
        
        // Layer street map (OpenStreetMap)
        mapLayers.street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        });
        
        // Layer satelit (Esri World Imagery)
        mapLayers.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri',
            maxZoom: 19
        });
        
        // Set default layer
        currentTileLayer = mapLayers.street;
        currentTileLayer.addTo(map);
        
        // Tambahkan markers untuk setiap titik sampah
        wastePoints.forEach(point => {
            addMarkerToMap(point);
        });
        
        // Update stats
        updateStats();
        
        // Force map to refresh
        setTimeout(function() {
            map.invalidateSize();
        }, 100);
        
    } catch (error) {
        console.error('Error initializing map:', error);
        document.getElementById('map').innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #e74c3c; text-align: center; padding: 20px;"><p><i class="fas fa-exclamation-triangle"></i><br>Gagal memuat peta. Silakan refresh halaman.</p></div>';
    }
}

// Tambahkan marker ke peta
function addMarkerToMap(point) {
    try {
        if (!map) {
            console.error('Map not initialized');
            return;
        }

        const statusColor = point.capacity > 90 ? '#e74c3c' : point.capacity > 70 ? '#f39c12' : '#27ae60';
        const statusText = point.capacity > 90 ? 'Kritis' : point.capacity > 70 ? 'Peringatan' : 'Normal';
        const statusClass = point.capacity > 90 ? 'status-critical' : point.capacity > 70 ? 'status-warning' : 'status-normal';
        
        // Custom icon dengan warna sesuai status
        const customIcon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="font-size: 2rem; color: ${statusColor}; ${point.capacity > 90 ? 'animation: pulse 2s infinite;' : ''}">
                    <i class="fas fa-map-marker-alt"></i>
                   </div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 40],
            popupAnchor: [0, -40]
        });
        
        // Buat marker
        const marker = L.marker([point.lat, point.lng], { icon: customIcon })
            .addTo(map)
            .bindPopup(`
                <div class="popup-content">
                    <h3><i class="fas fa-map-marker-alt"></i> ${point.name}</h3>
                    <div class="capacity" style="color: ${statusColor};">${point.capacity}%</div>
                    <div class="status ${statusClass}">${statusText}</div>
                    <p style="color: #7f8c8d; margin-top: 0.5rem; font-size: 0.85rem;">
                        <i class="fas fa-trash-alt"></i> Titik Pengumpulan Sampah
                    </p>
                </div>
            `);
        
        markers.push({ point: point, marker: marker });
        
    } catch (error) {
        console.error('Error adding marker:', error);
    }
}

// Pusatkan peta
function centerMap() {
    // Disabled - using fake map placeholder
    console.log('Map control disabled - using placeholder');
    return;
}

// Toggle tipe peta
function toggleMapType() {
    // Disabled - using fake map placeholder
    console.log('Map control disabled - using placeholder');
    return;
}

// Tambahkan marker baru dari form
function addNewMarkerFromForm(data) {
    try {
        // Generate koordinat random di sekitar Bangkalan untuk demo
        const newPoint = {
            id: wastePoints.length + 1,
            name: data.location,
            capacity: data.capacity === 'critical' ? 95 : data.capacity === 'high' ? 80 : data.capacity === 'medium' ? 50 : 25,
            lat: -7.0456 + (Math.random() - 0.5) * 0.05,
            lng: 112.7519 + (Math.random() - 0.5) * 0.05,
            status: data.capacity === 'critical' ? 'critical' : data.capacity === 'high' ? 'warning' : 'normal'
        };
        
        wastePoints.push(newPoint);
        
        if (map) {
            addMarkerToMap(newPoint);
            updateStats();
            
            // Zoom ke marker baru
            map.setView([newPoint.lat, newPoint.lng], 15);
        }
    } catch (error) {
        console.error('Error adding new marker:', error);
    }
}

// Add smooth scroll for navigation links
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if (targetId !== '#home' && targetId !== '#about') {
            const targetSection = document.querySelector(targetId);
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth' });
            }
        }
    });
});

// Update stats dynamically
function updateStats() {
    const totalPoints = wastePoints.length;
    const availablePoints = wastePoints.filter(p => p.capacity < 70).length;
    const nearlyFullPoints = wastePoints.filter(p => p.capacity >= 70 && p.capacity < 90).length;
    const criticalPoints = wastePoints.filter(p => p.capacity >= 90).length;
    
    // You can update the DOM if needed
    console.log({
        total: totalPoints,
        available: availablePoints,
        nearlyFull: nearlyFullPoints,
        critical: criticalPoints
    });
}

// Initialize stats
updateStats();

// Add animation on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = 'fadeIn 0.6s ease forwards';
        }
    });
}, observerOptions);

// Observe all sections
document.querySelectorAll('section').forEach(section => {
    observer.observe(section);
});

// Real-time clock for footer (optional enhancement)
function updateClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    // You can display this somewhere if needed
}

setInterval(updateClock, 1000);

// Pesan selamat datang di console
console.log('%c🌿 TPS-SMART - Sistem Manajemen Tempat Pembuangan Sampah', 'color: #2ecc71; font-size: 16px; font-weight: bold;');
console.log('%cVersi 1.0.0', 'color: #7f8c8d; font-size: 12px;');
console.log('%cDikembangkan untuk masa depan yang lebih bersih dan hijau 🌍', 'color: #3498db; font-size: 12px;');
