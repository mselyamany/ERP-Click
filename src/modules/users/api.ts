import { ErpUser, UserRoleConfig } from './types';
import { sampleUsers, sampleRoles } from '../../data/mockData';

const USERS_STORAGE_KEY = 'erp_click_users';

export const usersApi = {
  getUsers: (): ErpUser[] => {
    try {
      const stored = localStorage.getItem(USERS_STORAGE_KEY);
      return stored ? JSON.parse(stored) : sampleUsers;
    } catch {
      return sampleUsers;
    }
  },

  saveUsers: (users: ErpUser[]): void => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Failed to save users', e);
    }
  },

  getRoles: (): UserRoleConfig[] => {
    return sampleRoles;
  }
};
