import { useState, useMemo } from 'react';
import { useErp } from '../../../context/ErpContext';
import { ErpUser, UserRole, UserStats } from '../types';

export const useUsers = () => {
  const {
    users,
    roles,
    addUser,
    updateUser,
    deleteUser,
    addRole,
    updateRole,
    deleteRole,
    updateRolePermissions,
    resetRolePermissions,
    currentUser,
    setCurrentUser,
    selectedUserProfileId,
    setSelectedUserProfileId,
    userProfileTab,
    setUserProfileTab,
    openUserProfile,
    activityLogs,
    language
  } = useErp();

  const isAr = language === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.jobTitle && user.jobTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.branch && user.branch.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchRole = roleFilter === 'all' || user.role === roleFilter;
      const matchStatus = statusFilter === 'all' || user.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const stats: UserStats = useMemo(() => {
    return {
      totalUsers: users.length,
      activeUsers: users.filter(u => u.status === 'active').length,
      totalRoles: roles.length,
      recentLogins: users.filter(u => (u.lastLogin && u.lastLogin.includes('اليوم')) || u.lastLogin?.includes('الآن')).length
    };
  }, [users, roles]);

  const toggleUserStatus = (id: string) => {
    const user = users.find(u => u.id === id);
    if (!user) return;
    updateUser(id, {
      status: user.status === 'active' ? 'inactive' : 'active'
    });
  };

  return {
    users: filteredUsers,
    allUsers: users,
    roles,
    currentUser,
    setCurrentUser,
    selectedUserProfileId,
    setSelectedUserProfileId,
    userProfileTab,
    setUserProfileTab,
    openUserProfile,
    activityLogs,
    stats,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
    addUser,
    updateUser,
    deleteUser,
    addRole,
    updateRole,
    deleteRole,
    updateRolePermissions,
    resetRolePermissions,
    toggleUserStatus,
    isAr
  };
};
