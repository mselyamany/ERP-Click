import { useErp } from '../../../context/ErpContext';
import { calculateAttendanceStats, groupEmployeesByDepartment } from '../hrLogic';

export function useHr() {
  const {
    employees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    setEmployeeAttendance,
    settings,
    formatCurrency,
    language
  } = useErp();

  const attendanceStats = calculateAttendanceStats(employees);
  const departmentGroups = groupEmployeesByDepartment(employees);

  return {
    employees,
    attendanceStats,
    departmentGroups,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    setEmployeeAttendance,
    settings,
    formatCurrency,
    language
  };
}
