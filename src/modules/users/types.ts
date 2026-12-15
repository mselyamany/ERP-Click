import {
  ErpUser,
  UserRole,
  BuiltInUserRole,
  UserRoleConfig,
  UserPermission
} from '../../types/erp';

export type {
  ErpUser,
  UserRole,
  BuiltInUserRole,
  UserRoleConfig,
  UserPermission
};

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  totalRoles: number;
  recentLogins: number;
}
