import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import Navbar from '../components/Navbar';
import { driverTracking } from '../services/driverTracking';
import './DriverDashboard.css';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const DriverDashboard = () => {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== 'driver') {
      navigate('/driver');
      return;
    }

    // auto-resume tracking after refresh (only stops when driver clicks Stop)
    driverTracking.hydrateFromStorage();

    unsubscribeRef.current = driverTracking.subscribe((snap) => {
      setIsTracking(snap.isTracking);
      setCurrentLocation(snap.currentLocation);
    });

    return () => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      // IMPORTANT: do not stop tracking here; it must persist across refresh/logout/navigation
    };
  }, [user, loading, navigate]);

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    driverTracking.start(user.driverId);
  };

  const stopTracking = () => {
    driverTracking.stop();
  };

  // eslint-disable-next-line no-unused-vars
  const handleLogout = () => {
    logout();
    navigate('/driver');
  };

  return (
    <div className="driver-dashboard">
      <Navbar />
      <main className="dashboard-main">
        <div className="control-buttons">
          <button
            onClick={startTracking}
            disabled={isTracking}
            className={`btn ${isTracking ? 'btn-secondary' : 'btn-success'}`}
          >
            Start Track
          </button>
          <button
            onClick={stopTracking}
            disabled={!isTracking}
            className={`btn ${!isTracking ? 'btn-secondary' : 'btn-danger'}`}
          >
            Stop
          </button>
        </div>
        <div className="map-container">
          <h2>Map</h2>
          {currentLocation ? (
            <MapContainer
              center={currentLocation}
              zoom={13}
              style={{ height: '500px', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <Marker position={currentLocation}>
                <Popup>Your current location</Popup>
              </Marker>
            </MapContainer>
          ) : (
            <div className="map-placeholder">
              {isTracking ? 'Getting your location...' : 'Click "Start Track" to begin tracking'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default DriverDashboard;
