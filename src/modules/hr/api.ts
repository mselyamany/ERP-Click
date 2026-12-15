import { Employee } from './types';
import { sampleEmployees } from '../../data/mockData';

const STORAGE_KEYS = {
  EMPLOYEES: 'erp_click_employees'
};

export const hrApi = {
  getEmployees(): Employee[] {
    const data = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    return data ? JSON.parse(data) : sampleEmployees;
  },

  saveEmployees(employees: Employee[]): void {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
  }
};
