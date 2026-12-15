import { Project } from './types';
import { sampleProjects } from '../../data/mockData';

const STORAGE_KEYS = {
  PROJECTS: 'erp_click_projects'
};

export const projectsApi = {
  getProjects(): Project[] {
    const data = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    return data ? JSON.parse(data) : sampleProjects;
  },

  saveProjects(projects: Project[]): void {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  }
};
