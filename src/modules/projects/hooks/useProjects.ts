import { useErp } from '../../../context/ErpContext';
import { calculateProjectProgress, calculateProjectBudgetBurn, summarizeProjects } from '../projectsLogic';

export function useProjects() {
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    toggleTask,
    clients,
    formatCurrency,
    language
  } = useErp();

  const summary = summarizeProjects(projects);

  return {
    projects,
    summary,
    clients,
    addProject,
    updateProject,
    deleteProject,
    toggleTask,
    calculateProjectProgress,
    calculateProjectBudgetBurn,
    formatCurrency,
    language
  };
}
