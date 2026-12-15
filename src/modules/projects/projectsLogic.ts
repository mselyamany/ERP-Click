import { Project, Task } from './types';

export function calculateProjectProgress(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const completed = tasks.filter(t => t.completed).length;
  return Math.round((completed / tasks.length) * 100);
}

export function calculateProjectBudgetBurn(budget: number, spent: number) {
  const remaining = Math.max(0, budget - spent);
  const burnPercent = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const isOverBudget = spent > budget;

  return { remaining, burnPercent, isOverBudget };
}

export function summarizeProjects(projects: Project[]) {
  const activeCount = projects.filter(p => p.status === 'in_progress').length;
  const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
  const totalSpent = projects.reduce((s, p) => s + p.spent, 0);

  return { activeCount, totalBudget, totalSpent };
}
