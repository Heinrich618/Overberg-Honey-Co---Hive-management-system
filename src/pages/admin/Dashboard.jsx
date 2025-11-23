import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { dataService } from '../../db/services';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../../components/Card';
import { Select } from '../../components/Input';
import { Button } from '../../components/Button';
import { Download, Trash2, Activity, MapPin, Package, TrendingUp, Box, Leaf, Clock, User, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { BeeLoader } from '../../components/BeeLoader';

export const Dashboard = () => {
    const [stats, setStats] = useState({
        activeHives: 0,
        sites: 0,
        catchingBoxes: 0,
        supersHarvested: 0,
        openStands: 0,
        availablePollination: 0
    });
    const [areas, setAreas] = useState([]);
    const [farms, setFarms] = useState([]);
    const [sites, setSites] = useState([]);
    const [overCapacitySites, setOverCapacitySites] = useState([]);
    const [selectedArea, setSelectedArea] = useState('');
    const [selectedFarm, setSelectedFarm] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [availableYears, setAvailableYears] = useState([]);
    const [loading, setLoading] = useState(true);

    // Chart data
    const [topSites, setTopSites] = useState([]);
    const [productionTrends, setProductionTrends] = useState([]);
    const [siteCapacity, setSiteCapacity] = useState([]);
    const [recentRecords, setRecentRecords] = useState([]);
    const [showAllHistory, setShowAllHistory] = useState(false);
    const [users, setUsers] = useState([]);
    const [dateRange, setDateRange] = useState('30'); // days
    const [editingRecord, setEditingRecord] = useState(null);
    const [editFormData, setEditFormData] = useState({});
    const [chartData, setChartData] = useState([]);
    const [farmCapacityIssues, setFarmCapacityIssues] = useState([]);
    const [dismissedFarms, setDismissedFarms] = useState([]);
    const [siteSearchQuery, setSiteSearchQuery] = useState('');
    const [productionDays, setProductionDays] = useState(7);

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        calculateStats();
    }, [selectedArea, selectedFarm, selectedYear, productionDays]);

    const loadInitialData = async () => {
        const [allAreas, allFarms, allSites, allRecords, allUsers] = await Promise.all([
            dataService.getAreas(),
            dataService.getFarms(),
            dataService.getSites(),
            dataService.getRecords(),
            dataService.getUsers()
        ]);
        setAreas(allAreas || []);
        setFarms(allFarms || []);
        setSites(allSites || []);
        setUsers(allUsers || []);

        // Process recent records
        const sortedRecords = [...allRecords].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setRecentRecords(sortedRecords);

        // Extract available years
        const years = [...new Set(allRecords.map(r => new Date(r.timestamp).getFullYear()))].sort((a, b) => b - a);
        setAvailableYears(years);

        setLoading(false);
    };

    const handleBackup = async () => {
        try {
            const [areas, farms, sites, records] = await Promise.all([
                dataService.getAreas(),
                dataService.getFarms(),
                dataService.getSites(),
                dataService.getRecords()
            ]);

            const backupData = {
                timestamp: new Date().toISOString(),
                areas,
                farms,
                sites,
                records
            };

            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `overberg_honey_backup_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Backup failed:', error);
            alert('Failed to create backup');
        }
    };

    const calculateStats = useCallback(async () => {
        try {
            // Early return if critical data isn't loaded yet
            if (!areas || !farms || !sites || areas.length === 0) {
                console.log('Waiting for data to load...');
                setStats({
                    activeHives: 0,
                    sites: 0,
                    catchingBoxes: 0,
                    supersHarvested: 0,
                    openStands: 0,
                    availablePollination: 0
                });
                return;
            }

            const records = await dataService.getRecords();
            if (!Array.isArray(records)) {
                console.error('Records is not an array:', records);
                return;
            }

            // FIX: Filter directly by areaId and farmId instead of going through sites
            let filteredRecords = records;

            if (selectedArea) {
                filteredRecords = filteredRecords.filter(r => r.areaId === Number(selectedArea));
            }

            if (selectedFarm) {
                filteredRecords = filteredRecords.filter(r => r.farmId === Number(selectedFarm));
            }

            if (selectedYear) {
                filteredRecords = filteredRecords.filter(r => new Date(r.timestamp).getFullYear() === Number(selectedYear));
            }

            // Get latest record per site
            const latestRecordsBySite = {};
            filteredRecords.forEach(r => {
                const key = `${r.farmId}-${r.siteId}`;
                if (!latestRecordsBySite[key] || new Date(r.timestamp) > new Date(latestRecordsBySite[key].timestamp)) {
                    latestRecordsBySite[key] = r;
                }
            });

            const latestRecords = Object.values(latestRecordsBySite);

            // Count unique sites
            const uniqueSites = new Set(latestRecords.map(r => `${r.farmId}-${r.siteId}`)).size;

            const newStats = {
                activeHives: latestRecords.reduce((sum, r) => sum + (Number(r.activeHives) || 0), 0),
                sites: uniqueSites,
                catchingBoxes: latestRecords.reduce((sum, r) => sum + (Number(r.catchingBoxes) || 0), 0),
                supersHarvested: filteredRecords.reduce((sum, r) => sum + (Number(r.supersHarvested) || 0), 0),
                openStands: latestRecords.reduce((sum, r) => sum + (Number(r.openStands) || 0), 0),
                availablePollination: latestRecords.reduce((sum, r) => sum + (Number(r.availablePollination) || 0), 0),
            };

            setStats(newStats);

            // Check for over-capacity sites
            const overCapacity = [];
            for (const record of latestRecords) {
                const site = sites.find(s => s.farmId === record.farmId && s.siteNumber === record.siteId);
                if (site && Number(record.activeHives) > site.maxHives) {
                    const farm = farms.find(f => f.id === record.farmId);
                    const area = areas.find(a => a.id === record.areaId);
                    overCapacity.push({
                        area: area?.name || 'Unknown',
                        farm: farm?.name || 'Unknown',
                        siteNumber: record.siteId,
                        activeHives: Number(record.activeHives),
                        maxHives: site.maxHives,
                        excess: Number(record.activeHives) - site.maxHives
                    });
                }
            }
            setOverCapacitySites(overCapacity);

            // Calculate Top Performing Sites (by total supers harvested)
            const sitePerformance = latestRecords.map(record => {
                const site = sites.find(s => s.farmId === record.farmId && s.siteNumber === record.siteId);
                const farm = farms.find(f => f.id === record.farmId);
                const area = areas.find(a => a.id === record.areaId);

                // Get total supers harvested for this site from all records
                const siteTotalSupers = filteredRecords
                    .filter(r => r.farmId === record.farmId && r.siteId === record.siteId)
                    .reduce((sum, r) => sum + (Number(r.supersHarvested) || 0), 0);

                return {
                    label: `${area?.name || 'Unknown'} - ${farm?.name || 'Unknown'} - Site ${record.siteId}`,
                    value: siteTotalSupers,
                    maxValue: 100 // Will be normalized to max value
                };
            }).sort((a, b) => b.value - a.value).slice(0, 3); // Top 3 sites

            // Normalize to the highest value for bar chart display
            if (sitePerformance.length > 0) {
                const maxSupers = Math.max(...sitePerformance.map(s => s.value), 1);
                sitePerformance.forEach(s => s.maxValue = maxSupers);
            }
            setTopSites(sitePerformance);


            // Calculate Production Trends (dynamic days based on productionDays state)
            const trendDays = [];
            const today = new Date();
            for (let i = productionDays - 1; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];

                const dayRecords = filteredRecords.filter(r => {
                    if (!r.timestamp) return false;
                    const recordDateObj = new Date(r.timestamp);
                    if (isNaN(recordDateObj.getTime())) return false;
                    const recordDate = recordDateObj.toISOString().split('T')[0];
                    return recordDate === dateStr;
                });

                const totalSupers = dayRecords.reduce((sum, r) => sum + (Number(r.supersHarvested) || 0), 0);
                trendDays.push({
                    date: dateStr,
                    label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    value: totalSupers
                });
            }
            const maxTrend = Math.max(...trendDays.map(d => d.value), 1);
            const trendsWithPercentage = trendDays.map(d => ({ ...d, percentage: (d.value / maxTrend) * 100 }));
            console.log(`Production Trends for ${productionDays} days:`, trendsWithPercentage.length, 'data points');
            setProductionTrends(trendsWithPercentage);

            // Calculate Hives per Area for Chart
            const hivesPerAreaMap = {};
            latestRecords.forEach(r => {
                const areaName = areas.find(a => a.id === r.areaId)?.name || 'Unknown';
                hivesPerAreaMap[areaName] = (hivesPerAreaMap[areaName] || 0) + (Number(r.activeHives) || 0);
            });
            const hivesData = Object.entries(hivesPerAreaMap).map(([name, hives]) => ({
                name,
                hives
            }));
            setChartData(hivesData);

            // Calculate Site Capacity (all sites with their utilization)
            const capacityData = latestRecords.map(record => {
                const site = sites.find(s => s.farmId === record.farmId && s.siteNumber === record.siteId);
                const farm = farms.find(f => f.id === record.farmId);
                const area = areas.find(a => a.id === record.areaId);
                const activeHives = Number(record.activeHives) || 0;
                const maxHives = site?.maxHives || 100;
                const percentage = (activeHives / maxHives) * 100;

                return {
                    label: `${area?.name || 'Unknown'} - ${farm?.name || 'Unknown'} - Site ${record.siteId}`,
                    activeHives,
                    maxHives,
                    percentage: Math.min(percentage, 100),
                    level: percentage < 70 ? 'low' : percentage < 90 ? 'medium' : 'high'
                };
            }).sort((a, b) => b.percentage - a.percentage).slice(0, 8);
            setSiteCapacity(capacityData);

            // Check for Farm Capacity (Sum of Site Max Hives vs Farm Max Hives)
            const farmIssues = [];
            farms.forEach(farm => {
                if (dismissedFarms.includes(farm.id)) return;
                const farmSites = sites.filter(s => s.farmId === farm.id);
                const totalSiteMax = farmSites.reduce((sum, s) => sum + (Number(s.maxHives) || 0), 0);
                if (farm.maxHives > 0 && totalSiteMax > farm.maxHives) {
                    farmIssues.push({
                        id: farm.id,
                        farmName: farm.name,
                        farmMax: farm.maxHives,
                        siteTotal: totalSiteMax,
                        excess: totalSiteMax - farm.maxHives
                    });
                }
            });
            setFarmCapacityIssues(farmIssues);
        } catch (error) {
            console.error('Error calculating stats:', error);
        }
    }, [selectedArea, selectedFarm, selectedYear, areas, farms, sites, dismissedFarms, productionDays]);

    const { info, success, error: toastError } = useToast();

    const handleClearRecordsByFarm = async () => {
        if (!selectedFarm) {
            toastError('Please select a farm first');
            return;
        }

        const farmName = farms.find(f => f.id === Number(selectedFarm))?.name;
        const confirmMessage = `⚠️ WARNING: This will permanently delete ALL records for "${farmName}".

This action CANNOT be undone!

Are you absolutely sure you want to continue?`;

        if (window.confirm(confirmMessage)) {
            try {
                await dataService.clearRecordsByFarm(selectedFarm);
                success(`All records for ${farmName} have been cleared`);
                calculateStats();
            } catch (err) {
                toastError('Failed to clear records');
            }
        }
    };

    const handleClearAllRecords = async () => {
        const confirmMessage = `⚠️ CRITICAL WARNING: This will permanently delete ALL RECORDS in the entire database!

This includes records for ALL farms and ALL areas.

This action CANNOT be undone!

Type "DELETE ALL" below to confirm:`;

        const userInput = window.prompt(confirmMessage);

        if (userInput && userInput.toUpperCase() === 'DELETE ALL') {
            try {
                await dataService.clearAllRecords();
                success('All records have been cleared from the database');
                calculateStats();
            } catch (err) {
                toastError('Failed to clear all records');
            }
        } else if (userInput !== null) {
            toastError('Confirmation text did not match. Records were not deleted.');
        }
    };

    const handleExport = async () => {
        try {
            let records = await dataService.getRecords();
            const allAreas = await dataService.getAreas();
            const allFarms = await dataService.getFarms();

            if (!records || records.length === 0) {
                info('No data to export');
                return;
            }

            // Apply filters
            if (selectedArea) {
                records = records.filter(r => r.areaId === Number(selectedArea));
            }
            if (selectedFarm) {
                records = records.filter(r => r.farmId === Number(selectedFarm));
            }
            if (selectedYear) {
                records = records.filter(r => new Date(r.timestamp).getFullYear() === Number(selectedYear));
            }

            if (records.length === 0) {
                info('No records match the current filters');
                return;
            }

            const csvData = records.map(r => {
                const area = allAreas.find(a => a.id === r.areaId)?.name || 'Unknown';
                const farm = allFarms.find(f => f.id === r.farmId)?.name || 'Unknown';
                return {
                    Date: r.timestamp ? new Date(r.timestamp).toLocaleDateString() : '',
                    Time: r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : '',
                    Area: area,
                    Farm: farm,
                    Site: r.siteId || '',
                    ActiveHives: r.activeHives || 0,
                    Supers: r.supers || 0,
                    HivesWithoutSuper: r.hivesWithoutSuper || 0,
                    SupersHarvested: r.supersHarvested || 0,
                    CatchingBoxes: r.catchingBoxes || 0,
                    OpenStands: r.openStands || 0,
                    AvailablePollination: r.availablePollination || 0,
                    Pallet: r.pallet || 0,
                    MetalStand: r.metalStand || 0,
                    MetalStandLong: r.metalStandLong || 0,
                    Other: r.other || 0,
                    Comments: r.comments || ''
                };
            });

            const headers = Object.keys(csvData[0]);
            const csvContent = [
                headers.join(','),
                ...csvData.map(row => headers.map(fieldName => {
                    const value = row[fieldName] === null || row[fieldName] === undefined ? '' : row[fieldName];
                    // Escape quotes and wrap in quotes if contains comma, newline, or quote
                    const stringValue = String(value).replace(/"/g, '""');
                    return stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')
                        ? `"${stringValue}"`
                        : stringValue;
                }).join(','))
            ].join('\r\n');

            // Add UTF-8 BOM for Excel compatibility
            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', `honey_data_export_${new Date().toISOString().slice(0, 10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error('Export failed:', err);
            toastError('Failed to export data');
        }
    };

    if (loading) return <BeeLoader />;

    // Filter farms based on selected area
    const filteredFarms = selectedArea
        ? (farms || []).filter(f => f && f.areaId === Number(selectedArea))
        : (farms || []);

    return (
        <div>
            <div className="dashboard-header">
                <h1 className="page-title">Dashboard</h1>
                <div className="action-bar">
                    <Button onClick={handleExport} variant="secondary">
                        <Download size={18} />
                        Export Data
                    </Button>
                    {selectedFarm && (
                        <Button onClick={handleClearRecordsByFarm} variant="secondary" style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}>
                            <Trash2 size={18} />
                            Clear Farm Records
                        </Button>
                    )}
                    <Button onClick={handleClearAllRecords} variant="secondary" style={{ color: '#DC2626', borderColor: '#DC2626', fontWeight: 'bold' }}>
                        <Trash2 size={18} />
                        Clear All Records
                    </Button>
                </div>
            </div>

            <Card style={{ marginBottom: '2rem', padding: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                    <div>
                        <Select
                            label="Filter by Area"
                            id="area-filter"
                            value={selectedArea}
                            onChange={(e) => {
                                setSelectedArea(e.target.value);
                                setSelectedFarm(''); // Reset farm when area changes
                            }}
                            options={[
                                { value: '', label: 'All Areas' },
                                ...(areas || []).map(a => ({ value: a?.id || '', label: a?.name || 'Unknown' }))
                            ]}
                        />
                    </div>
                    <div>
                        <Select
                            label="Filter by Farm"
                            id="farm-filter"
                            value={selectedFarm}
                            onChange={(e) => setSelectedFarm(e.target.value)}
                            options={(filteredFarms || []).map(f => ({ value: f?.id || '', label: f?.name || 'Unknown' }))}
                            disabled={!selectedArea && (farms || []).length > 100}
                        />
                    </div>
                    <div>
                        <Select
                            label="Filter by Year"
                            id="year-filter"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            options={[
                                { value: '', label: 'All Years' },
                                ...availableYears.map(y => ({ value: y, label: y }))
                            ]}
                        />
                    </div>
                </div>
            </Card>

            {/* Over-Capacity Alerts */}
            {overCapacitySites.length > 0 && (
                <Card className="alert-card">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                        <div style={{ color: '#DC2626', marginTop: '0.25rem' }}>
                            <Activity size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ fontWeight: 'bold', color: '#991B1B', marginBottom: '0.5rem' }}>
                                Over-Capacity Sites ({overCapacitySites.length})
                            </h3>
                            <div style={{ display: 'grid', gap: '0.5rem' }}>
                                {overCapacitySites.map((site, idx) => (
                                    <div key={idx} style={{ fontSize: '0.875rem', color: '#7F1D1D' }}>
                                        <strong>{site.area} → {site.farm} → Site {site.siteNumber}:</strong>{' '}
                                        {site.activeHives} hives (max: {site.maxHives}) -
                                        <span style={{ fontWeight: 'bold', color: '#DC2626' }}> +{site.excess} over capacity</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Card>
            )}

            {/* Farm Capacity Alerts */}
            {farmCapacityIssues.length > 0 && (
                <Card className="alert-card" style={{ backgroundColor: '#FFF7ED', borderColor: '#FDBA74', marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                        <div style={{ color: '#EA580C', marginTop: '0.25rem' }}>
                            <Activity size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h3 style={{ fontWeight: 'bold', color: '#9A3412', marginBottom: '0.5rem' }}>
                                Farm Configuration Warnings ({farmCapacityIssues.length})
                            </h3>
                            <div style={{ display: 'grid', gap: '0.5rem' }}>
                                {farmCapacityIssues.map((issue, idx) => (
                                    <div key={idx} style={{ fontSize: '0.875rem', color: '#9A3412', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span>
                                            <strong>{issue.farmName}:</strong> Total Site Max ({issue.siteTotal}) exceeds Farm Max ({issue.farmMax}) by {issue.excess}.
                                        </span>
                                        <button
                                            onClick={() => setDismissedFarms(prev => [...prev, issue.id])}
                                            style={{ background: 'none', border: 'none', color: '#9A3412', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.75rem' }}
                                        >
                                            Dismiss
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Card>
            )}

            <div className="stats-grid">
                <StatCard title="Active Hives" value={stats.activeHives} color="primary" icon={Activity} />
                <StatCard title="Sites" value={stats.sites} color="secondary" icon={MapPin} />
                <StatCard title="Catching Boxes" value={stats.catchingBoxes} color="warning" icon={Package} />
                <StatCard title="Supers Harvested" value={stats.supersHarvested} color="success" icon={TrendingUp} />
                <StatCard title="Open Stands" value={stats.openStands} color="secondary" icon={Box} />
                <StatCard title="Available Pollination" value={stats.availablePollination} color="primary" icon={Leaf} />
            </div>

            {/* Charts Section */}
            {selectedArea && (
                <div className="chart-grid">
                    {/* Top Performing Sites */}
                    <div className="chart-container">
                        <h3 className="chart-title">
                            <TrendingUp size={20} />
                            Top Performing Sites
                        </h3>
                        {topSites.length > 0 ? (
                            <div className="bar-chart">
                                {topSites.map((site, idx) => (
                                    <div
                                        key={idx}
                                        className="bar-item"
                                        title={`${site.label}\nTotal Supers Harvested: ${site.value}\nRanked #${idx + 1} in selected area`}
                                        style={{ cursor: 'help' }}
                                    >
                                        <div className="bar-label">{site.label.length > 20 ? site.label.substring(0, 20) + '...' : site.label}</div>
                                        <div className="bar-wrapper">
                                            <div
                                                className="bar-fill"
                                                style={{ width: `${(site.value / site.maxValue) * 100}%` }}
                                            >
                                                <span className="bar-value">{site.value} supers</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">No data available</div>
                        )}
                    </div>

                    {/* Production Trends */}
                    <div className="chart-container">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 className="chart-title" style={{ margin: 0 }}>
                                <Clock size={20} />
                                Production Trends
                            </h3>
                            <select
                                value={productionDays}
                                onChange={(e) => setProductionDays(Number(e.target.value))}
                                style={{
                                    padding: '0.5rem 0.75rem',
                                    border: '1px solid #E5E7EB',
                                    borderRadius: '6px',
                                    fontSize: '0.875rem',
                                    outline: 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value={7}>Last 7 Days</option>
                                <option value={14}>Last 14 Days</option>
                                <option value={30}>Last 30 Days</option>
                            </select>
                        </div>
                        {productionTrends.some(d => d.value > 0) ? (
                            <div style={{ height: '300px', width: '100%', marginTop: '1rem' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={productionTrends} key={`production-${productionDays}`}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis
                                            dataKey="label"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fontSize: 11 }}
                                            interval={productionDays === 30 ? 2 : productionDays === 14 ? 1 : 0}
                                            angle={productionDays > 7 ? -45 : 0}
                                            textAnchor={productionDays > 7 ? "end" : "middle"}
                                            height={productionDays > 7 ? 70 : 30}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fontSize: 12 }}
                                        />
                                        <Tooltip
                                            cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                        />
                                        <Bar dataKey="value" fill="#10B981" radius={[4, 4, 0, 0]} name="Supers Harvested">
                                            <LabelList dataKey="value" position="top" style={{ fill: '#059669', fontSize: '12px', fontWeight: 'bold' }} />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="empty-state">No production data in last {productionDays} days</div>
                        )}
                    </div>
                </div>
            )}

            {/* Site Capacity Overview */}
            {selectedArea && siteCapacity.length > 0 && (
                <div className="chart-container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3 className="chart-title" style={{ margin: 0 }}>
                            <Box size={20} />
                            Site Capacity Overview
                        </h3>
                        <div style={{ position: 'relative', width: '250px' }}>
                            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                            <input
                                type="text"
                                placeholder="Search sites..."
                                value={siteSearchQuery}
                                onChange={(e) => setSiteSearchQuery(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.5rem 0.75rem 0.5rem 2.5rem',
                                    border: '1px solid #E5E7EB',
                                    borderRadius: '6px',
                                    fontSize: '0.875rem',
                                    outline: 'none'
                                }}
                            />
                        </div>
                    </div>
                    <div className="capacity-list">
                        {siteCapacity
                            .filter(site =>
                                siteSearchQuery === '' ||
                                site.label.toLowerCase().includes(siteSearchQuery.toLowerCase())
                            )
                            .slice(0, siteSearchQuery ? 20 : 8)
                            .map((site, idx) => (
                                <div key={idx} className="capacity-item">
                                    <div className="capacity-header">
                                        <span className="capacity-label">{site.label}</span>
                                        <span className="capacity-percentage">
                                            {site.activeHives}/{site.maxHives} ({Math.round(site.percentage)}%)
                                        </span>
                                    </div>
                                    <div className="capacity-bar">
                                        <div
                                            className={`capacity-fill ${site.level}`}
                                            style={{ width: `${site.percentage}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        {siteCapacity.filter(site =>
                            siteSearchQuery === '' ||
                            site.label.toLowerCase().includes(siteSearchQuery.toLowerCase())
                        ).length === 0 && (
                                <div style={{ padding: '2rem', textAlign: 'center', color: '#9CA3AF' }}>
                                    No sites found matching "{siteSearchQuery}"
                                </div>
                            )}
                    </div>
                </div>
            )}

            {/* Recent Inspections Widget */}
            <div className="chart-container" style={{ marginTop: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>Recent Inspections</h3>
                    <Button variant="secondary" onClick={() => setShowAllHistory(!showAllHistory)} style={{ fontSize: '0.875rem', padding: '0.25rem 0.75rem' }}>
                        {showAllHistory ? (
                            <>Show Less <ChevronUp size={16} style={{ marginLeft: '4px' }} /></>
                        ) : (
                            <>View All <ChevronDown size={16} style={{ marginLeft: '4px' }} /></>
                        )}
                    </Button>
                </div>

                <div className="capacity-list">
                    {recentRecords.slice(0, showAllHistory ? 20 : 5).map((record, index) => {
                        const site = sites.find(s => s.farmId === record.farmId && s.siteNumber === record.siteId);
                        const farm = farms.find(f => f.id === record.farmId);
                        const area = areas.find(a => a.id === record.areaId);
                        const user = users.find(u => u.name === record.capturedBy || u.username === record.capturedBy);
                        const employeeName = user?.name || record.capturedBy || 'Unknown';

                        return (
                            <div key={record.id || index} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '1rem',
                                backgroundColor: 'white',
                                borderRadius: '0.5rem',
                                border: '1px solid var(--color-border)',
                                marginBottom: '0.5rem'
                            }}>
                                <div>
                                    <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                        {area?.name || 'Unknown'} - {farm?.name || 'Unknown'} - Site {record.siteId}
                                    </span>
                                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                        <span style={{ display: 'flex', alignItems: 'center' }}>
                                            <Clock size={12} style={{ marginRight: '4px' }} />
                                            {record.timestamp ? new Date(record.timestamp).toLocaleString() : 'Unknown Date'}
                                        </span>
                                        <span style={{ display: 'flex', alignItems: 'center' }}>
                                            <User size={12} style={{ marginRight: '4px' }} />
                                            {employeeName}
                                        </span>
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <span style={{ display: 'block', fontWeight: 600, color: 'var(--color-primary)' }}>
                                        {record.supersHarvested > 0 ? `+${record.supersHarvested} Supers` : 'Inspection'}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                        {record.activeHives} Active Hives
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                    {recentRecords.length === 0 && (
                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                            No inspections recorded yet.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, color = 'primary', icon: Icon }) => {
    const getColors = (c) => {
        switch (c) {
            case 'primary':
                return {
                    value: 'var(--color-primary)',
                    bg: '#EEF2FF',
                    iconBg: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)'
                };
            case 'success':
                return {
                    value: 'var(--color-accent)',
                    bg: '#D1FAE5',
                    iconBg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                };
            case 'warning':
                return {
                    value: 'var(--color-warning)',
                    bg: '#FEF3C7',
                    iconBg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)'
                };
            default:
                return {
                    value: 'var(--color-text-primary)',
                    bg: '#F1F5F9',
                    iconBg: 'linear-gradient(135deg, #64748B 0%, #475569 100%)'
                };
        }
    };

    const colors = getColors(color);

    return (
        <Card className="stat-card">
            <div className="stat-header">
                <div>
                    <h3 className="stat-title">{title}</h3>
                    <div className="stat-value" style={{ color: colors.value }}>
                        {value.toLocaleString()}
                    </div>
                </div>
                {Icon && (
                    <div
                        className="stat-icon"
                        style={{
                            background: colors.iconBg,
                            color: 'white'
                        }}
                    >
                        <Icon size={24} />
                    </div>
                )}
            </div>
        </Card>
    );
};
