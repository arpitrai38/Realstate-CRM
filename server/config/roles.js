export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COMPANY_ADMIN: 'company_admin',
  BRANCH_MANAGER: 'branch_manager',
  SALES_MANAGER: 'sales_manager',
  SALES_EXECUTIVE: 'sales_executive',
  ACCOUNTANT: 'accountant',
  CUSTOMER: 'customer',
}

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.COMPANY_ADMIN]: 'Company Admin',
  [ROLES.BRANCH_MANAGER]: 'Branch Manager',
  [ROLES.SALES_MANAGER]: 'Sales Manager',
  [ROLES.SALES_EXECUTIVE]: 'Sales Executive',
  [ROLES.ACCOUNTANT]: 'Accountant',
  [ROLES.CUSTOMER]: 'Customer',
}

export const MODULES = [
  'companies',
  'branches',
  'employees',
  'roles',
  'properties',
  'owners',
  'leads',
  'customers',
  'tasks',
  'site_visits',
  'bookings',
  'payments',
  'commissions',
  'reports',
  'documents',
  'settings',
  'subscriptions',
]

export const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export']

const fullActions = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  approve: true,
  export: true,
}

const readWriteActions = {
  view: true,
  create: true,
  edit: true,
  delete: false,
  approve: false,
  export: true,
}

const viewOnlyActions = {
  view: true,
  create: false,
  edit: false,
  delete: false,
  approve: false,
  export: false,
}

const emptyActions = {
  view: false,
  create: false,
  edit: false,
  delete: false,
  approve: false,
  export: false,
}

function buildModuleMap(overrides = {}) {
  const result = {}
  for (const mod of MODULES) {
    result[mod] = { ...(overrides[mod] || emptyActions) }
  }
  return result
}

export const DEFAULT_ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    financialAccess: true,
    branchLevelOnly: false,
    modules: buildModuleMap(
      Object.fromEntries(MODULES.map((m) => [m, { ...fullActions }])),
    ),
  },
  [ROLES.COMPANY_ADMIN]: {
    financialAccess: true,
    branchLevelOnly: false,
    modules: buildModuleMap({
      branches: { ...fullActions },
      employees: { ...fullActions },
      roles: { ...fullActions },
      properties: { ...fullActions },
      owners: { ...fullActions },
      leads: { ...fullActions },
      customers: { ...fullActions },
      tasks: { ...fullActions },
      site_visits: { ...fullActions },
      bookings: { ...fullActions },
      payments: { ...fullActions },
      commissions: { ...fullActions },
      reports: { ...fullActions },
      documents: { ...fullActions },
      settings: { ...fullActions },
      subscriptions: { ...readWriteActions },
    }),
  },
  [ROLES.BRANCH_MANAGER]: {
    financialAccess: true,
    branchLevelOnly: true,
    modules: buildModuleMap({
      branches: { ...viewOnlyActions, edit: true },
      employees: { ...readWriteActions },
      properties: { ...fullActions },
      owners: { ...readWriteActions },
      leads: { ...fullActions },
      customers: { ...readWriteActions },
      tasks: { ...fullActions },
      site_visits: { ...fullActions },
      bookings: { ...readWriteActions, approve: true },
      payments: { ...viewOnlyActions, export: true },
      commissions: { ...viewOnlyActions, approve: true },
      reports: { ...viewOnlyActions, export: true },
      documents: { ...readWriteActions, approve: true },
    }),
  },
  [ROLES.SALES_MANAGER]: {
    financialAccess: false,
    branchLevelOnly: true,
    modules: buildModuleMap({
      employees: { ...viewOnlyActions },
      properties: { ...readWriteActions },
      owners: { ...readWriteActions },
      leads: { ...fullActions },
      customers: { ...readWriteActions },
      tasks: { ...fullActions },
      site_visits: { ...fullActions },
      bookings: { ...readWriteActions, approve: true },
      commissions: { ...viewOnlyActions },
      reports: { ...viewOnlyActions, export: true },
      documents: { ...readWriteActions },
    }),
  },
  [ROLES.SALES_EXECUTIVE]: {
    financialAccess: false,
    branchLevelOnly: true,
    modules: buildModuleMap({
      properties: { ...viewOnlyActions },
      owners: { ...viewOnlyActions },
      leads: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
      customers: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
      tasks: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
      site_visits: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
      bookings: { view: true, create: true, edit: false, delete: false, approve: false, export: false },
      commissions: { ...viewOnlyActions },
      documents: { view: true, create: true, edit: false, delete: false, approve: false, export: false },
    }),
  },
  [ROLES.ACCOUNTANT]: {
    financialAccess: true,
    branchLevelOnly: false,
    modules: buildModuleMap({
      properties: { ...viewOnlyActions },
      customers: { ...viewOnlyActions },
      bookings: { ...viewOnlyActions, approve: true, export: true },
      payments: { ...fullActions },
      commissions: { ...fullActions },
      reports: { ...viewOnlyActions, export: true },
      documents: { ...readWriteActions, approve: true },
    }),
  },
  [ROLES.CUSTOMER]: {
    financialAccess: false,
    branchLevelOnly: false,
    modules: buildModuleMap({
      properties: { ...viewOnlyActions },
      leads: { view: true, create: true, edit: false, delete: false, approve: false, export: false },
      site_visits: { view: true, create: true, edit: false, delete: false, approve: false, export: false },
      bookings: { ...viewOnlyActions },
      payments: { ...viewOnlyActions },
      documents: { ...viewOnlyActions },
    }),
  },
}
