export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'farm_manager', label: 'Farm Manager' },
  { value: 'hr', label: 'HR' },
  { value: 'veterinary', label: 'Veterinary' },
  { value: 'data_entry', label: 'Data Entry' },
  { value: 'worker', label: 'Worker' },
];

const permissions = {
  admin: {
    screens: ['*'],
    collections: { '*': ['view', 'create', 'edit', 'delete'] },
  },
  farm_manager: {
    screens: [
      'whome', 'alerts', 'profitinsight', 'feedefficiency', 'pigperformance',
      'market', 'reproduction', 'stock', 'pigs', 'feeding', 'sales',
      'daylogs', 'health', 'tasks', 'performance',
      'weeklyreport', 'pdfreports', 'kpi', 'dailyentry', 'feedentry',
      'saleentry', 'buyentry', 'pigentry', 'assessment',
    ],
    collections: {
      pigs: ['view', 'create', 'edit', 'delete'],
      feeds: ['view', 'create', 'edit', 'delete'],
      sales: ['view', 'create', 'edit', 'delete'],
      logs: ['view', 'create', 'edit', 'delete'],
      expenses: ['view', 'create', 'edit', 'delete'],
      incomes: ['view', 'create', 'edit', 'delete'],
      vaccinations: ['view', 'create', 'edit', 'delete'],
      tasks: ['view', 'create', 'edit', 'delete'],
      assessments: ['view', 'create', 'edit', 'delete'],
      reproductions: ['view', 'create', 'edit', 'delete'],
      stock: ['view', 'create', 'edit', 'delete'],
      pendingPigs: ['view', 'create', 'edit', 'delete'],
      auditLogs: ['view'],
      users: ['view'],
      activities: ['view', 'edit'],
      marketSurveys: ['view', 'create', 'edit', 'delete'],
    },
  },
  hr: {
    screens: ['whome', 'mycontract', 'mysalary', 'payroll'],
    collections: {
      salaries: ['view'],
      salaryConfigs: ['view'],
      contracts: ['view'],
      advances: ['view'],
      bonusRequests: ['view'],
      users: ['view'],
    },
  },
  veterinary: {
    screens: ['whome', 'alerts', 'pigperformance', 'reproduction', 'pigs', 'health', 'daylogs', 'performance', 'weeklyreport', 'pdfreports', 'assessment', 'dailyentry', 'tasks'],
    collections: {
      pigs: ['view', 'edit'],
      logs: ['view', 'create', 'edit'],
      vaccinations: ['view', 'create', 'edit', 'delete'],
      assessments: ['view', 'create', 'edit', 'delete'],
      reproductions: ['view', 'create', 'edit', 'delete'],
      tasks: ['view', 'edit'],
    },
  },
  data_entry: {
    screens: ['whome', 'dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'assessment', 'pigs', 'feeding', 'sales', 'daylogs', 'stock'],
    collections: {
      pigs: ['view', 'create', 'edit'],
      feeds: ['view', 'create', 'edit'],
      sales: ['view', 'create', 'edit'],
      logs: ['view', 'create', 'edit'],
      stock: ['view', 'create', 'edit'],
      assessments: ['view', 'create'],
      pendingPigs: ['view', 'create', 'edit'],
      activities: ['create'],
    },
  },
  worker: {
    screens: [
      'whome', 'dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry',
      'assessment', 'advances', 'bonus', 'mycontract', 'mysalary', 'tasks',
    ],
    collections: {
      pigs: ['view', 'create'],
      stock: ['view', 'create', 'edit'],
      feeds: ['view', 'create'],
      sales: ['view', 'create'],
      logs: ['view', 'create'],
      tasks: ['view', 'edit'],
      assessments: ['view', 'create'],
      pendingPigs: ['view', 'create'],
      salaries: ['view'],
      salaryConfigs: ['view'],
      advances: ['view', 'create'],
      bonusRequests: ['view', 'create'],
      contracts: ['view'],
      activities: ['create'],
    },
  },
};

const LEGACY_ROLE_ALIASES = {
  'human resources': 'hr',
  human_resources: 'hr',
};

export function normalizeRole(role) {
  const normalized = String(role || 'worker').toLowerCase().trim();
  const canonical = LEGACY_ROLE_ALIASES[normalized] || normalized;
  return permissions[canonical] ? canonical : 'worker';
}

export function getRolePermissions(role) {
  return permissions[normalizeRole(role)];
}

export function canAccess(user, resourceType, resource, action = 'view') {
  const role = normalizeRole(user?.role);
  const rolePermissions = permissions[role];
  if (!rolePermissions) return false;

  if (resourceType === 'screens') {
    return rolePermissions.screens.includes('*') || rolePermissions.screens.includes(resource);
  }

  if (resourceType === 'collections') {
    if (rolePermissions.collections['*']?.includes(action)) return true;
    return rolePermissions.collections[resource]?.includes(action) || false;
  }

  return false;
}

export function hasAnyCollectionPermission(user, collection, actions = ['view']) {
  return actions.some(action => canAccess(user, 'collections', collection, action));
}
