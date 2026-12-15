import {
  ProjectStatus,
  Task,
  Project,
  ProjectTaskType,
  TaskTypeMaster,
  ProjectTaskStatus,
  ProjectTask,
  ContractStatus,
  ContractClause,
  ContractLegalDocument,
  ProjectContract,
  CertificateType,
  CertificatePartyType,
  CertificateStatus,
  CertificateItem,
  CertificatePayment,
  ProjectCertificate
} from '../../types/erp';

export type {
  ProjectStatus,
  Task,
  Project,
  ProjectTaskType,
  TaskTypeMaster,
  ProjectTaskStatus,
  ProjectTask,
  ContractStatus,
  ContractClause,
  ContractLegalDocument,
  ProjectContract,
  CertificateType,
  CertificatePartyType,
  CertificateStatus,
  CertificateItem,
  CertificatePayment,
  ProjectCertificate
};

export interface ProjectStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalBudget: number;
  totalSpent: number;
  totalContractsCount: number;
  totalContractsValue: number;
  activeContractsCount: number;
}
