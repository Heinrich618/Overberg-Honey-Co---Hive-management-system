import React, { useState, useEffect } from 'react';
import { dataService } from '../../db/services';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input, Select } from '../../components/Input';
import { ChevronRight, ChevronLeft, Camera, Save, AlertTriangle } from 'lucide-react';

export const EmployeeFlow = () => {
    const [step, setStep] = useState(1);
    const [selections, setSelections] = useState({
        area: null,
        farm: null,
        site: null
    });
    const [formData, setFormData] = useState({
        siteNumber: '',
        activeHives: '',
        supers: '',
        hivesWithoutSuper: '',
        supersHarvested: '',
        catchingBoxes: '',
        openStands: '',
        availablePollination: '',
        pallet: '',
        metalStand: '',
        metalStandLong: '',
        other: '',
        comments: '',
        notes: ''
    });

    const [areas, setAreas] = useState([]);
    const [farms, setFarms] = useState([]);
    const [sites, setSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    const { success, warning } = useToast();

    useEffect(() => {
        loadAreas();
    }, []);

    const loadAreas = async () => {
        const data = await dataService.getAreas();
        setAreas(data);
        setLoading(false);
    };

    const handleAreaSelect = async (areaId) => {
        const area = areas.find(a => a.id === Number(areaId));
        setSelections(prev => ({ ...prev, area }));

        const farmsData = await dataService.getFarms(areaId);
        setFarms(farmsData);
        setStep(2);
    };

    const handleFarmSelect = async (farmId) => {
        const farm = farms.find(f => f.id === Number(farmId));
        setSelections(prev => ({ ...prev, farm }));

        const sitesData = await dataService.getSites(farmId);
        setSites(sitesData);
        setStep(3);
    };

    const handleSiteSelect = (siteId) => {
        const site = sites.find(s => s.id === Number(siteId));
        setSelections(prev => ({ ...prev, site }));
        setFormData(prev => ({ ...prev, siteNumber: site.siteNumber }));
        setStep(4);
    };

    const handleBack = () => {
        setStep(prev => prev - 1);
    };

    const handlePhotoSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setPhoto(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const maxHives = selections.site?.maxHives || 0;
        const currentActive = Number(formData.activeHives) || 0;

        if (maxHives > 0 && currentActive > maxHives) {
            warning(`Active hives (${currentActive}) exceeds maximum allowed (${maxHives})!`, 5000);
        }

        // Open stands is already calculated in state

        // FIX: Convert empty strings to null for cleaner data
        const cleanFormData = Object.fromEntries(
            Object.entries(formData).map(([key, value]) => [
                key,
                value === '' ? null : value
            ])
        );

        // Create FormData for file upload
        const submitData = new FormData();
        submitData.append('areaId', selections.area.id);
        submitData.append('farmId', selections.farm.id);
        submitData.append('siteId', selections.site.siteNumber);
        submitData.append('timestamp', new Date().toISOString());

        // Append all form fields
        Object.entries(cleanFormData).forEach(([key, value]) => {
            if (value !== null) submitData.append(key, value);
        });

        submitData.append('openStands', formData.openStands || 0);

        // Append photo if selected
        if (photo) {
            submitData.append('photo', photo);
        }

        await dataService.addRecord(submitData);
        success('Data saved successfully!');

        setStep(3);
        setFormData({
            siteNumber: '',
            activeHives: '',
            supers: '',
            hivesWithoutSuper: '',
            supersHarvested: '',
            catchingBoxes: '',
            openStands: '',
            availablePollination: '',
            pallet: '',
            metalStand: '',
            metalStandLong: '',
            other: '',
            comments: ''
        });
        setPhoto(null);
        setPhotoPreview(null);
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>
                    {step === 1 && 'Select Area'}
                    {step === 2 && 'Select Farm'}
                    {step === 3 && 'Select Site'}
                    {step === 4 && 'Capture Data'}
                </h1>
                {step > 1 && (
                    <Button variant="secondary" onClick={handleBack}>
                        <ChevronLeft size={18} style={{ marginRight: '0.5rem' }} />
                        Back
                    </Button>
                )}
            </div>

            {step === 1 && (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {areas.map((area) => (
                        <Card
                            key={area.id}
                            onClick={() => handleAreaSelect(area.id)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem' }}
                        >
                            <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>{area.name}</span>
                            <ChevronRight size={20} color="var(--color-text-muted)" />
                        </Card>
                    ))}
                    {areas.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                            No areas found. Ask admin to add areas.
                        </div>
                    )}
                </div>
            )}

            {step === 2 && (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    <div style={{ padding: '0.75rem', backgroundColor: '#EFF6FF', borderRadius: '0.5rem', color: '#1E40AF', fontWeight: '500', textAlign: 'center' }}>
                        Selected Area: {selections.area?.name}
                    </div>
                    {farms.map((farm) => (
                        <Card
                            key={farm.id}
                            onClick={() => handleFarmSelect(farm.id)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem' }}
                        >
                            <div>
                                <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>{farm.name}</div>
                            </div>
                            <ChevronRight size={20} color="var(--color-text-muted)" />
                        </Card>
                    ))}
                    {farms.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                            No farms found in this area.
                        </div>
                    )}
                </div>
            )}

            {step === 3 && (
                <div style={{ display: 'grid', gap: '1rem' }}>
                    {sites.map((site) => (
                        <Card
                            key={site.id}
                            onClick={() => handleSiteSelect(site.id)}
                            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem' }}
                        >
                            <div>
                                <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>Site {site.siteNumber}</div>
                            </div>
                            <ChevronRight size={20} color="var(--color-text-muted)" />
                        </Card>
                    ))}
                    {sites.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                            No sites found for this farm. Ask admin to add sites.
                        </div>
                    )}
                </div>
            )}

            {step === 4 && (
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>Capture Data</h2>
                    <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: '#FFFBEB', borderRadius: '0.5rem' }}>
                        <div style={{ fontWeight: 'bold' }}>{selections.farm.name} - Site {selections.site.siteNumber}</div>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <Card>
                            <div style={{ display: 'grid', gap: '1rem' }}>
                                <Input
                                    label="Active Hives"
                                    type="number"
                                    min="0"
                                    value={formData.activeHives}
                                    onChange={(e) => {
                                        const active = Number(e.target.value);
                                        const max = selections.site?.maxHives || 0;
                                        // Auto-calculate Open Stands: Max - Active (min 0)
                                        const open = Math.max(0, max - active);

                                        setFormData({
                                            ...formData,
                                            activeHives: e.target.value,
                                            openStands: open // Auto-set open stands
                                        });
                                    }}
                                    required
                                />
                                <Input
                                    label="Supers"
                                    type="number"
                                    min="0"
                                    value={formData.supers}
                                    onChange={(e) => setFormData({ ...formData, supers: e.target.value })}
                                />
                                <Input
                                    label="Hives without Supers"
                                    type="number"
                                    min="0"
                                    value={formData.hivesWithoutSuper}
                                    onChange={(e) => setFormData({ ...formData, hivesWithoutSuper: e.target.value })}
                                />
                                <Input
                                    label="Supers Harvested"
                                    type="number"
                                    min="0"
                                    value={formData.supersHarvested}
                                    onChange={(e) => setFormData({ ...formData, supersHarvested: e.target.value })}
                                />
                                <Input
                                    label="Catching Boxes"
                                    type="number"
                                    min="0"
                                    value={formData.catchingBoxes}
                                    onChange={(e) => setFormData({ ...formData, catchingBoxes: e.target.value })}
                                />
                                <Input
                                    label="Open Stands (Auto-calculated)"
                                    type="number"
                                    value={formData.openStands}
                                    readOnly
                                    style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}
                                />
                                <Input
                                    label="Available for Pollination"
                                    type="number"
                                    min="0"
                                    value={formData.availablePollination}
                                    onChange={(e) => setFormData({ ...formData, availablePollination: e.target.value })}
                                />

                                <div style={{ borderTop: '1px solid #E5E7EB', margin: '1rem 0' }} />
                                <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Equipment</h3>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <Input
                                        label="Pallet"
                                        type="number"
                                        min="0"
                                        value={formData.pallet}
                                        onChange={(e) => setFormData({ ...formData, pallet: e.target.value })}
                                    />
                                    <Input
                                        label="Metal Stand"
                                        type="number"
                                        min="0"
                                        value={formData.metalStand}
                                        onChange={(e) => setFormData({ ...formData, metalStand: e.target.value })}
                                    />
                                    <Input
                                        label="Metal Stand Long"
                                        type="number"
                                        min="0"
                                        value={formData.metalStandLong}
                                        onChange={(e) => setFormData({ ...formData, metalStandLong: e.target.value })}
                                    />
                                    <Input
                                        label="Other"
                                        type="number"
                                        min="0"
                                        value={formData.other}
                                        onChange={(e) => setFormData({ ...formData, other: e.target.value })}
                                    />
                                </div>

                                <div style={{ borderTop: '1px solid #E5E7EB', margin: '1rem 0' }} />

                                <div style={{ marginTop: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: 'var(--color-text-primary)' }}>
                                        Notes (Optional)
                                    </label>
                                    <textarea
                                        value={formData.notes || ''}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        placeholder="Add any observations, issues, or comments..."
                                        maxLength={500}
                                        style={{
                                            width: '100%',
                                            minHeight: '80px',
                                            padding: '0.75rem',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: 'var(--radius-md)',
                                            fontSize: '1rem',
                                            fontFamily: 'inherit',
                                            resize: 'vertical'
                                        }}
                                    />
                                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                                        {(formData.notes || '').length}/500 characters
                                    </div>
                                </div>

                                <div style={{ borderTop: '1px solid #E5E7EB', margin: '1rem 0' }} />
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Photo (Optional)</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        onChange={handlePhotoSelect}
                                        style={{ display: 'none' }}
                                        id="photo-input"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() => document.getElementById('photo-input').click()}
                                        style={{ width: '100%', marginBottom: '1rem' }}
                                    >
                                        <Camera size={18} style={{ marginRight: '0.5rem' }} />
                                        {photo ? 'Change Photo' : 'Take Photo'}
                                    </Button>
                                    {photoPreview && (
                                        <img
                                            src={photoPreview}
                                            alt="Preview"
                                            style={{ width: '100%', borderRadius: '0.5rem', marginBottom: '1rem' }}
                                        />
                                    )}
                                </div>
                            </div>

                            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
                                <Button type="submit">
                                    <Save size={18} style={{ marginRight: '0.5rem' }} />
                                    Save Record
                                </Button>
                            </div>
                        </Card>
                    </form>
                </div>
            )}
        </div>
    );
};
