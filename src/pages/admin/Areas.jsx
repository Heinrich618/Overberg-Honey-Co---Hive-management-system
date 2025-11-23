import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../../db/services';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Trash2, Plus, ArrowRight } from 'lucide-react';

export const Areas = () => {
    const [areas, setAreas] = useState([]);
    const [newAreaName, setNewAreaName] = useState('');
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        loadAreas();
    }, []);

    const loadAreas = async () => {
        const data = await dataService.getAreas();
        setAreas(data);
        setLoading(false);
    };

    const { success, error: toastError } = useToast();

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newAreaName.trim()) return;

        try {
            await dataService.addArea({ name: newAreaName });
            setNewAreaName('');
            loadAreas();
            success('Area added successfully');
        } catch (err) {
            toastError('Failed to add area');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure? This might affect linked farms.')) {
            try {
                await dataService.deleteArea(id);
                await loadAreas();
                success('Area deleted successfully');
            } catch (error) {
                console.error('Error deleting area:', error);
                toastError('Failed to delete area: ' + error.message);
            }
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '2rem' }}>Manage Areas</h1>

            <Card style={{ marginBottom: '2rem' }}>
                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                        <Input
                            label="New Area Name"
                            id="new-area"
                            value={newAreaName}
                            onChange={(e) => setNewAreaName(e.target.value)}
                            placeholder="e.g. Bredasdorp"
                            required
                        />
                    </div>
                    <Button type="submit" style={{ marginBottom: '1rem' }}>
                        <Plus size={18} style={{ marginRight: '0.5rem' }} />
                        Add Area
                    </Button>
                </form>
            </Card>

            <div style={{ display: 'grid', gap: '1rem' }}>
                {areas.map((area) => (
                    <Card key={area.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem' }}>
                        <span style={{ fontWeight: '500', fontSize: '1.1rem' }}>{area.name}</span>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <Button
                                variant="secondary"
                                onClick={() => navigate(`/admin/farms?areaId=${area.id}`)}
                                title="Manage Farms in this Area"
                            >
                                <span style={{ marginRight: '0.5rem' }}>Farms</span>
                                <ArrowRight size={18} />
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => handleDelete(area.id)}
                                style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                                title="Delete Area"
                            >
                                <Trash2 size={18} />
                            </Button>
                        </div>
                    </Card>
                ))}
                {areas.length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                        No areas found. Add one above.
                    </div>
                )}
            </div>
        </div>
    );
};
