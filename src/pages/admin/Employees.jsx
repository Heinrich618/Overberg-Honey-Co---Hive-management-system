import React, { useState, useEffect } from 'react';
import { userService } from '../../db/services';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input, Select } from '../../components/Input';
import { Trash2, Plus, User } from 'lucide-react';
import { ROLES } from '../../db/schema';

export const Employees = () => {
    const [users, setUsers] = useState([]);
    const [newUser, setNewUser] = useState({
        name: '',
        username: '',
        password: '',
        role: ROLES.EMPLOYEE
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        const allUsers = await userService.getAllUsers();
        setUsers(allUsers);
        setLoading(false);
    };

    const { success, error: toastError } = useToast();

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newUser.username || !newUser.password) return;

        try {
            await userService.createUser({
                ...newUser,
                role: newUser.role
            });
            setNewUser({ name: '', username: '', password: '', role: ROLES.EMPLOYEE });
            loadUsers();
            success(`${newUser.role === ROLES.ADMIN ? 'Admin' : 'Employee'} added successfully`);
        } catch (err) {
            toastError('Error creating user (username might be taken)');
        }
    };

    const handleDelete = async (id) => {
        if (!id) {
            console.error('Attempted to delete user with invalid ID:', id);
            toastError('Invalid user ID');
            return;
        }

        if (window.confirm('Are you sure you want to delete this user?')) {
            try {
                console.log('Deleting user with ID:', id);
                await userService.deleteUser(id);
                await loadUsers();
                success('Employee deleted successfully');
            } catch (err) {
                console.error('Error deleting user:', err);
                toastError(`Error deleting user: ${err.message || 'Unknown error'}`);
            }
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '2rem' }}>Manage Employees</h1>

            <Card style={{ marginBottom: '2rem' }}>
                <form onSubmit={handleAdd}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem' }}>
                        <Input
                            label="Full Name"
                            id="emp-name"
                            value={newUser.name}
                            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                            placeholder="John Doe"
                            required
                        />
                        <Input
                            label="Username"
                            id="emp-username"
                            value={newUser.username}
                            onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                            placeholder="johndoe"
                            required
                        />
                        <Input
                            label="Password"
                            id="emp-password"
                            type="password"
                            value={newUser.password}
                            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                            placeholder="******"
                            required
                        />
                        <Select
                            label="Role"
                            id="emp-role"
                            value={newUser.role}
                            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                            options={[
                                { value: ROLES.EMPLOYEE, label: 'Employee' },
                                { value: ROLES.ADMIN, label: 'Admin' }
                            ]}
                        />
                    </div>
                    <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                        <Button type="submit">
                            <Plus size={18} style={{ marginRight: '0.5rem' }} />
                            Add User
                        </Button>
                    </div>
                </form>
            </Card>

            <div style={{ display: 'grid', gap: '1rem' }}>
                {users.map((user) => (
                    <Card key={user.id} style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div style={{
                                width: '40px',
                                height: '40px',
                                backgroundColor: user.role === ROLES.ADMIN ? 'var(--color-primary)' : '#E5E7EB',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '1rem',
                                color: user.role === ROLES.ADMIN ? 'white' : 'var(--color-text-muted)'
                            }}>
                                <User size={20} />
                            </div>
                            <div>
                                <h3 style={{ fontWeight: 'bold' }}>{user.name || user.username}</h3>
                                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                    @{user.username} • <span style={{ textTransform: 'capitalize' }}>{user.role}</span>
                                </p>
                            </div>
                        </div>
                        {user.username !== 'admin' && (
                            <Button
                                variant="secondary"
                                onClick={() => handleDelete(user.id)}
                                style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                            >
                                <Trash2 size={18} />
                            </Button>
                        )}
                    </Card>
                ))}
            </div>
        </div>
    );
};
