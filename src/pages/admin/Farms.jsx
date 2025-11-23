import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { dataService } from '../../db/services';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input, Select } from '../../components/Input';
import { Trash2, Plus, Edit2, X, Check, MapPin } from 'lucide-react';

import { useToast } from '../../contexts/ToastContext';

export const Farms = () => {
    const [searchParams] = useSearchParams();
    const preSelectedAreaId = searchParams.get('areaId');
    const { success, error: toastError } = useToast();

    const [farms, setFarms] = useState([]);
    const [areas, setAreas] = useState([]);
    const [sites, setSites] = useState({});
    const [expandedFarm, setExpandedFarm] = useState(null);
    const [editingFarm, setEditingFarm] = useState(null);
    const [editFormData, setEditFormData] = useState({});
    const [newSiteInputs, setNewSiteInputs] = useState({});
    const [lastInspections, setLastInspections] = useState({});
    const [formData, setFormData] = useState({
        name: '',
        areaId: preSelectedAreaId || '',
        farmerName: '',
        contact: '',
        specialInstructions: '',
        maxHives: ''
    });
    const [loading, setLoading] = useState(true);
    const [sortOrder, setSortOrder] = useState('newest');

    useEffect(() => {
        loadData();
    }, []);

    // Update formData if URL param changes or areas load
    useEffect(() => {
        if (preSelectedAreaId) {
            setFormData(prev => ({ ...prev, areaId: preSelectedAreaId }));
        }
    }, [preSelectedAreaId]);

    const loadData = async () => {
        const [allFarms, allAreas] = await Promise.all([
            dataService.getFarms(),
            dataService.getAreas()
        ]);
        setFarms(allFarms);
        setAreas(allAreas);
        setLoading(false);
    };

    const loadSites = async (farmId) => {
        const [farmSites, allRecords] = await Promise.all([
            dataService.getSites(farmId),
            dataService.getRecords()
        ]);
        setSites(prev => ({ ...prev, [farmId]: farmSites }));

        // Calculate last inspection for each site
        const inspections = {};
        farmSites.forEach(site => {
            const siteRecords = allRecords
                .filter(r => r.siteId === site.id && r.timestamp)
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            if (siteRecords.length > 0) {
                const lastRecord = siteRecords[0];
                const daysAgo = Math.floor((Date.now() - new Date(lastRecord.timestamp)) / (1000 * 60 * 60 * 24));
                inspections[site.id] = { daysAgo, timestamp: lastRecord.timestamp };
            }
        });
        setLastInspections(prev => ({ ...prev, ...inspections }));
    };

    const handleToggleFarm = async (farmId, e) => {
        e?.stopPropagation();
        if (expandedFarm === farmId) {
            setExpandedFarm(null);
        } else {
            setExpandedFarm(farmId);
            if (!sites[farmId]) {
                await loadSites(farmId);
            }
        }
    };

    const handleEditFarm = (farm, e) => {
        e?.stopPropagation();
        setEditingFarm(farm.id);
        setEditFormData({
            name: farm.name,
            areaId: farm.areaId,
            farmerName: farm.farmerName || '',
            contact: farm.contact || '',
            specialInstructions: farm.specialInstructions || '',
            maxHives: farm.maxHives || ''
        });
    };

    const handleCancelEdit = (e) => {
        e?.stopPropagation();
        setEditingFarm(null);
        setEditFormData({});
    };

    const handleSaveEdit = async (farmId, e) => {
        e?.stopPropagation();
        await dataService.updateFarm(farmId, {
            ...editFormData,
            areaId: Number(editFormData.areaId),
            maxHives: Number(editFormData.maxHives) || 0
        });
        setEditingFarm(null);
        setEditFormData({});
        loadData();
    };

    const handleAddSite = async (farmId) => {
        const siteData = newSiteInputs[farmId] || {};

        // Debug log
        console.log('Adding site for farm:', farmId, 'Data:', siteData);

        // Check if values exist (allowing 0)
        if (siteData.siteNumber === undefined || siteData.siteNumber === '' ||
            siteData.maxHives === undefined || siteData.maxHives === '') {
            toastError('Please enter both Site Number and Max Hives');
            return;
        }

        // Check for duplicate site numbers on this farm
        const existingSites = sites[farmId] || [];
        const duplicateSite = existingSites.find(s => s.siteNumber === Number(siteData.siteNumber));
        if (duplicateSite) {
            toastError(`Site ${siteData.siteNumber} already exists on this farm! Please use a different site number.`);
            return;
        }

        // Validate GPS coordinates if provided
        if (siteData.latitude || siteData.longitude) {
            const lat = Number(siteData.latitude);
            const lon = Number(siteData.longitude);

            if (isNaN(lat) || isNaN(lon)) {
                toastError('Invalid GPS coordinates. Please enter valid numbers.');
                return;
            }

            if (lat < -90 || lat > 90) {
                toastError('Latitude must be between -90 and 90');
                return;
            }

            if (lon < -180 || lon > 180) {
                toastError('Longitude must be between -180 and 180');
                return;
            }
        }

        try {
            await dataService.addSite({
                farmId,
                siteNumber: Number(siteData.siteNumber),
                maxHives: Number(siteData.maxHives),
                latitude: siteData.latitude ? Number(siteData.latitude) : null,
                longitude: siteData.longitude ? Number(siteData.longitude) : null
            });
            setNewSiteInputs(prev => ({ ...prev, [farmId]: { siteNumber: '', maxHives: '', latitude: '', longitude: '' } }));
            await loadSites(farmId);
            success('Site added successfully');
        } catch (err) {
            console.error('Error adding site:', err);
            toastError('Failed to add site');
        }
    };

    const handleUseLocation = (farmId) => {
        if (!navigator.geolocation) {
            toastError('Geolocation is not supported by your browser');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setNewSiteInputs(prev => ({
                    ...prev,
                    [farmId]: {
                        ...prev[farmId],
                        latitude: position.coords.latitude.toFixed(6),
                        longitude: position.coords.longitude.toFixed(6)
                    }
                }));
                success('Location captured!');
            },
            (error) => {
                console.error('Error getting location:', error);
                let msg = 'Unable to retrieve your location';
                if (error.code === 1) msg = 'Location permission denied. Please enable it in your browser settings.';
                else if (error.code === 2) msg = 'Location unavailable. Check your GPS/network.';
                else if (error.code === 3) msg = 'Location request timed out.';
                toastError(msg);
            }
        );
    };

    const handleDeleteSite = async (siteId, farmId) => {
        console.log('Attempting to delete site:', siteId, 'from farm:', farmId);
        if (!siteId) {
            console.error('Error: siteId is missing');
            return;
        }
        if (window.confirm('Delete this site?')) {
            try {
                await dataService.deleteSite(siteId);
                console.log('Site deleted successfully');
                await loadSites(farmId);
            } catch (error) {
                console.error('Error deleting site:', error);
                alert('Failed to delete site: ' + error.message);
            }
        }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.areaId) return;

        await dataService.addFarm({
            ...formData,
            areaId: Number(formData.areaId),
            maxHives: Number(formData.maxHives) || 0
        });

        setFormData({
            name: '',
            areaId: preSelectedAreaId || '',
            farmerName: '',
            contact: '',
            specialInstructions: '',
            maxHives: ''
        });
        loadData();
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure? This will delete all sites associated with this farm.')) {
            await dataService.deleteFarm(id);
            loadData();
        }
    };

    const getAreaName = (id) => areas.find(a => a.id === id)?.name || 'Unknown';

    if (loading) return <div>Loading...</div>;

    return (
        <div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '2rem' }}>Manage Farms</h1>

            {areas.length === 0 ? (
                <Card style={{ marginBottom: '2rem', padding: '2rem', textAlign: 'center', color: 'var(--color-warning)' }}>
                    <p><strong>No Areas Found.</strong></p>
                    <p style={{ marginTop: '0.5rem' }}>You must create an Area before you can add a Farm.</p>
                    <Button onClick={() => window.location.href = '/admin/areas'} style={{ marginTop: '1rem' }}>
                        Go to Areas
                    </Button>
                </Card>
            ) : (
                <Card style={{ marginBottom: '2rem' }}>
                    <form onSubmit={handleAdd}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <Input
                                label="Farm Name"
                                id="farm-name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                            <Select
                                label="Area"
                                id="farm-area"
                                value={formData.areaId}
                                onChange={(e) => setFormData({ ...formData, areaId: e.target.value })}
                                options={areas.map(a => ({ value: a.id, label: a.name }))}
                                required
                            />
                            <Input
                                label="Farmer Name"
                                id="farm-farmer"
                                value={formData.farmerName}
                                onChange={(e) => setFormData({ ...formData, farmerName: e.target.value })}
                                placeholder="e.g. Mr. Van Der Merwe"
                            />
                            <Input
                                label="Contact Info"
                                id="farm-contact"
                                value={formData.contact}
                                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                                placeholder="Phone number or email"
                            />
                            <Input
                                label="Max Hives"
                                id="farm-max-hives"
                                type="number"
                                min="0"
                                value={formData.maxHives}
                                onChange={(e) => setFormData({ ...formData, maxHives: e.target.value })}
                            />
                            <div style={{ gridColumn: '1 / -1' }}>
                                <Input
                                    label="Special Instructions"
                                    id="farm-instructions"
                                    value={formData.specialInstructions}
                                    onChange={(e) => setFormData({ ...formData, specialInstructions: e.target.value })}
                                />
                            </div>
                        </div>
                        <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                            <Button type="submit">
                                <Plus size={18} style={{ marginRight: '0.5rem' }} />
                                Add Farm
                            </Button>
                        </div>
                    </form>
                </Card>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem', alignItems: 'center', gap: '0.5rem', paddingRight: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Sort by:</span>
                <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #D1D5DB', width: 'auto', minWidth: '150px' }}
                >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                </select>
            </div>

            <div style={{ display: 'grid', gap: '1rem' }}>
                {[...farms]
                    .sort((a, b) => sortOrder === 'newest' ? b.id - a.id : a.id - b.id)
                    .map((farm) => (
                        <Card key={farm.id} style={{ padding: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                    {editingFarm === farm.id ? (
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                                            <Input
                                                label="Farm Name"
                                                value={editFormData.name}
                                                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                                            />
                                            <Select
                                                label="Area"
                                                value={editFormData.areaId}
                                                onChange={(e) => setEditFormData({ ...editFormData, areaId: e.target.value })}
                                                options={areas.map(a => ({ value: a.id, label: a.name }))}
                                            />
                                            <Input
                                                label="Farmer Name"
                                                value={editFormData.farmerName}
                                                onChange={(e) => setEditFormData({ ...editFormData, farmerName: e.target.value })}
                                            />
                                            <Input
                                                label="Contact"
                                                value={editFormData.contact}
                                                onChange={(e) => setEditFormData({ ...editFormData, contact: e.target.value })}
                                            />
                                            <Input
                                                label="Max Hives"
                                                type="number"
                                                value={editFormData.maxHives}
                                                onChange={(e) => setEditFormData({ ...editFormData, maxHives: e.target.value })}
                                            />
                                            <div style={{ gridColumn: '1 / -1' }}>
                                                <Input
                                                    label="Special Instructions"
                                                    value={editFormData.specialInstructions}
                                                    onChange={(e) => setEditFormData({ ...editFormData, specialInstructions: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', cursor: 'pointer' }} onClick={(e) => handleToggleFarm(farm.id, e)}>
                                                {farm.name} {expandedFarm === farm.id ? '▼' : '▶'}
                                            </h3>
                                            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                Area: {getAreaName(farm.areaId)} | Max Hives: {farm.maxHives}
                                            </p>
                                            {farm.farmerName && <p style={{ fontSize: '0.875rem', marginTop: '0.25rem', fontWeight: '500' }}>Farmer: {farm.farmerName}</p>}
                                            {farm.contact && <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>Contact: {farm.contact}</p>}
                                            {farm.specialInstructions && (
                                                <p style={{ fontSize: '0.875rem', marginTop: '0.25rem', fontStyle: 'italic' }}>
                                                    "{farm.specialInstructions}"
                                                </p>
                                            )}
                                        </>
                                    )}

                                    {expandedFarm === farm.id && editingFarm !== farm.id && (
                                        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
                                            <h4 style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Sites</h4>
                                            <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
                                                {sites[farm.id]?.map(site => {
                                                    const inspection = lastInspections[site.id];
                                                    const getInspectionColor = (days) => {
                                                        if (!days && days !== 0) return '#6B7280';
                                                        if (days < 7) return '#10B981'; // Green
                                                        if (days < 14) return '#F59E0B'; // Yellow
                                                        return '#EF4444'; // Red
                                                    };

                                                    return (
                                                        <div key={site.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--color-bg-secondary)', borderRadius: '4px' }}>
                                                            <div>
                                                                <div style={{ fontWeight: '500' }}>Site {site.siteNumber} - Max Hives: {site.maxHives}</div>
                                                                {inspection && (
                                                                    <div style={{ fontSize: '0.75rem', color: getInspectionColor(inspection.daysAgo), marginTop: '0.25rem' }}>
                                                                        Last inspected: {inspection.daysAgo === 0 ? 'Today' : `${inspection.daysAgo} day${inspection.daysAgo > 1 ? 's' : ''} ago`}
                                                                    </div>
                                                                )}
                                                                {!inspection && (
                                                                    <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem', fontStyle: 'italic' }}>
                                                                        Never inspected
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <Button variant="secondary" onClick={() => handleDeleteSite(site.id, farm.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                                                                <Trash2 size={14} />
                                                            </Button>
                                                        </div>
                                                    );
                                                })}
                                                {(!sites[farm.id] || sites[farm.id].length === 0) && (
                                                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>No sites yet. Add one below.</p>
                                                )}
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <Input
                                                        placeholder="Site Number"
                                                        type="number"
                                                        value={newSiteInputs[farm.id]?.siteNumber || ''}
                                                        onChange={(e) => setNewSiteInputs({ ...newSiteInputs, [farm.id]: { ...newSiteInputs[farm.id], siteNumber: e.target.value } })}
                                                        style={{ marginBottom: 0, flex: 1 }}
                                                    />
                                                    <Input
                                                        placeholder="Max Hives"
                                                        type="number"
                                                        value={newSiteInputs[farm.id]?.maxHives || ''}
                                                        onChange={(e) => setNewSiteInputs({ ...newSiteInputs, [farm.id]: { ...newSiteInputs[farm.id], maxHives: e.target.value } })}
                                                        style={{ marginBottom: 0, flex: 1 }}
                                                    />
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <Input
                                                        placeholder="Latitude"
                                                        type="number"
                                                        step="any"
                                                        value={newSiteInputs[farm.id]?.latitude || ''}
                                                        onChange={(e) => setNewSiteInputs({ ...newSiteInputs, [farm.id]: { ...newSiteInputs[farm.id], latitude: e.target.value } })}
                                                        style={{ marginBottom: 0, flex: 1 }}
                                                    />
                                                    <Input
                                                        placeholder="Longitude"
                                                        type="number"
                                                        step="any"
                                                        value={newSiteInputs[farm.id]?.longitude || ''}
                                                        onChange={(e) => setNewSiteInputs({ ...newSiteInputs, [farm.id]: { ...newSiteInputs[farm.id], longitude: e.target.value } })}
                                                        style={{ marginBottom: 0, flex: 1 }}
                                                    />
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => handleUseLocation(farm.id)}
                                                        title="Use My Location"
                                                        style={{ padding: '0.5rem' }}
                                                    >
                                                        <MapPin size={18} />
                                                    </Button>
                                                    <Button onClick={() => handleAddSite(farm.id)} style={{ padding: '0.5rem 1rem' }}>
                                                        <Plus size={18} />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    {editingFarm === farm.id ? (
                                        <>
                                            <Button onClick={(e) => handleSaveEdit(farm.id, e)} style={{ padding: '0.5rem' }} title="Save">
                                                <Check size={18} />
                                            </Button>
                                            <Button variant="secondary" onClick={handleCancelEdit} style={{ padding: '0.5rem' }} title="Cancel">
                                                <X size={18} />
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button variant="secondary" onClick={(e) => handleEditFarm(farm, e)} style={{ padding: '0.5rem' }} title="Edit farm">
                                                <Edit2 size={18} />
                                            </Button>
                                            <Button variant="secondary" onClick={() => handleDelete(farm.id)} style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)', padding: '0.5rem' }} title="Delete farm">
                                                <Trash2 size={18} />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                {farms.length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                        No farms found. Add one above.
                    </div>
                )}
            </div>
        </div>
    );
};
