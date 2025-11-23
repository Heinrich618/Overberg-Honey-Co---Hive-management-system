import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { dataService } from '../../db/services';
import { Select } from '../../components/Input';
import { Card } from '../../components/Card';
import { Map as MapIcon, Layers } from 'lucide-react';

// Fix for default marker icon in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export const TerritoryMap = () => {
    const [sites, setSites] = useState([]);
    const [farms, setFarms] = useState([]);
    const [areas, setAreas] = useState([]);
    const [selectedArea, setSelectedArea] = useState('');
    const [loading, setLoading] = useState(true);

    // Radius Toggles
    const [show15km, setShow15km] = useState(false);
    const [show3km, setShow3km] = useState(true);
    const [show5km, setShow5km] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [allSites, allFarms, allAreas] = await Promise.all([
                dataService.getSites(),
                dataService.getFarms(),
                dataService.getAreas()
            ]);
            console.log('🗺️ MAP: Loaded', allSites.length, 'sites');
            setSites(allSites);
            setFarms(allFarms);
            setAreas(allAreas);
        } catch (error) {
            console.error('Error loading map data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Filter sites - ONLY show sites with valid coordinates
    const filteredSites = useMemo(() => {
        const sitesWithCoords = sites.filter(s => {
            const hasCoords = s.latitude && s.longitude && !isNaN(s.latitude) && !isNaN(s.longitude);
            if (!hasCoords) {
                console.log(`❌ Site ${s.id} (Site #${s.siteNumber}) - NO COORDS:`, { lat: s.latitude, lng: s.longitude });
            } else {
                console.log(`✅ Site ${s.id} (Site #${s.siteNumber}) - HAS COORDS:`, { lat: s.latitude, lng: s.longitude });
            }
            return hasCoords;
        });

        console.log(`🗺️ MAP: ${sitesWithCoords.length} of ${sites.length} sites have coordinates`);

        if (!selectedArea) return sitesWithCoords;

        const farmsInArea = farms.filter(f => f.areaId === Number(selectedArea));
        const farmIds = farmsInArea.map(f => f.id);
        return sitesWithCoords.filter(s => farmIds.includes(s.farmId));
    }, [sites, selectedArea, farms]);

    // Calculate center
    const mapCenter = useMemo(() => {
        if (filteredSites.length === 0) return [-34.4, 19.8];
        const latSum = filteredSites.reduce((sum, site) => sum + site.latitude, 0);
        const lngSum = filteredSites.reduce((sum, site) => sum + site.longitude, 0);
        return [latSum / filteredSites.length, lngSum / filteredSites.length];
    }, [filteredSites]);

    if (loading) return <div>Loading map...</div>;

    return (
        <div style={{ height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column' }}>
            <div className="dashboard-header" style={{ marginBottom: '1rem' }}>
                <h1 className="page-title">
                    <MapIcon size={24} style={{ marginRight: '10px' }} />
                    Territory Map
                </h1>

                <div className="action-bar" style={{ gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'white', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600, marginRight: '0.5rem', display: 'flex', alignItems: 'center' }}>
                            <Layers size={16} style={{ marginRight: '4px' }} />
                            Radius:
                        </span>

                        <button onClick={() => setShow15km(!show15km)} style={{ padding: '4px 12px', borderRadius: '16px', border: 'none', background: show15km ? '#3B82F6' : '#E2E8F0', color: show15km ? 'white' : '#64748B', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                            1.5 km
                        </button>

                        <button onClick={() => setShow3km(!show3km)} style={{ padding: '4px 12px', borderRadius: '16px', border: 'none', background: show3km ? '#10B981' : '#E2E8F0', color: show3km ? 'white' : '#64748B', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                            3 km
                        </button>

                        <button onClick={() => setShow5km(!show5km)} style={{ padding: '4px 12px', borderRadius: '16px', border: 'none', background: show5km ? '#EF4444' : '#E2E8F0', color: show5km ? 'white' : '#64748B', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                            5 km
                        </button>
                    </div>

                    <div style={{ minWidth: '200px' }}>
                        <Select
                            value={selectedArea}
                            onChange={(e) => setSelectedArea(e.target.value)}
                            options={[
                                { value: '', label: 'All Areas' },
                                ...areas.map(a => ({ value: a.id, label: a.name }))
                            ]}
                            placeholder="Filter by Area"
                        />
                    </div>
                </div>
            </div>

            <Card style={{ flex: 1, padding: 0, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                <MapContainer center={mapCenter} zoom={10} style={{ height: '100%', width: '100%' }} key={`${mapCenter[0]}-${mapCenter[1]}`}>
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {filteredSites.map(site => {
                        const farm = farms.find(f => f.id === site.farmId);
                        const area = areas.find(a => a.id === farm?.areaId);
                        const siteName = `${area?.name || ''} - ${farm?.name || ''} - Site ${site.siteNumber}`;

                        return (
                            <React.Fragment key={site.id}>
                                <Marker position={[site.latitude, site.longitude]}>
                                    <Tooltip direction="top" offset={[0, -20]} opacity={1}>
                                        <span style={{ fontWeight: '600' }}>{area?.name} - {farm?.name} - Site {site.siteNumber}</span>
                                    </Tooltip>
                                    <Popup>
                                        <div style={{ padding: '5px' }}>
                                            <h3 style={{ margin: '0 0 5px 0', fontSize: '1rem', fontWeight: 600 }}>{siteName}</h3>
                                            <p style={{ margin: 0, color: '#64748B' }}>
                                                Max Hives: <strong>{site.maxHives}</strong>
                                            </p>
                                        </div>
                                    </Popup>
                                </Marker>

                                {show15km && (
                                    <Circle center={[site.latitude, site.longitude]} radius={1500} pathOptions={{ color: '#3B82F6', fillColor: '#3B82F6', fillOpacity: 0.1, weight: 1 }} />
                                )}

                                {show3km && (
                                    <Circle center={[site.latitude, site.longitude]} radius={3000} pathOptions={{ color: '#10B981', fillColor: '#10B981', fillOpacity: 0.1, weight: 1 }} />
                                )}

                                {show5km && (
                                    <Circle center={[site.latitude, site.longitude]} radius={5000} pathOptions={{ color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.05, weight: 1 }} />
                                )}
                            </React.Fragment>
                        );
                    })}
                </MapContainer>
            </Card>
        </div>
    );
};
