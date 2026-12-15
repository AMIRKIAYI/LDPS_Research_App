import type { User, Condition } from '../types';

export type Permission =
  | 'VIEW_DASHBOARD'
  | 'VIEW_SCHOOLS'
  | 'FILL_ATTENDANCE'
  | 'VERIFY_ATTENDANCE'
  | 'FILL_ASSESSMENT'
  | 'VERIFY_ASSESSMENT'
  | 'FILL_FIDELITY'
  | 'FILL_QUESTIONNAIRE'
  | 'FILL_INTERVIEW'
  | 'FILL_ROUTINE_PRACTICE'
  | 'VIEW_REPORTS'
  | 'EXPORT_CSV'
  | 'MANAGE_LEARNERS';   // NEW

export function permissionsFor(user: User | null): Set<Permission> {
  const set = new Set<Permission>();
  if (!user) return set;

  const condition: Condition | null = user.schoolCondition ?? null;

  if (user.role === 'RESEARCHER') {
    const all: Permission[] = [
      'VIEW_DASHBOARD', 'VIEW_SCHOOLS',
      'FILL_ATTENDANCE', 'VERIFY_ATTENDANCE',
      'FILL_ASSESSMENT', 'VERIFY_ASSESSMENT',
      'FILL_FIDELITY', 'FILL_QUESTIONNAIRE',
      'FILL_INTERVIEW', 'FILL_ROUTINE_PRACTICE',
      'VIEW_REPORTS', 'EXPORT_CSV',
    ];
    set.add('MANAGE_LEARNERS');
    all.forEach(p => set.add(p));
  }

  if (user.role === 'COUNTY_OFFICER') {
    ['VIEW_DASHBOARD', 'VIEW_SCHOOLS', 'VIEW_REPORTS'].forEach(p => set.add(p as Permission));
  }

  if (user.role === 'HEADTEACHER') {
    ['VIEW_DASHBOARD', 'VIEW_SCHOOLS',
     'VERIFY_ATTENDANCE', 'VERIFY_ASSESSMENT',
     'FILL_INTERVIEW', 'VIEW_REPORTS'].forEach(p => set.add(p as Permission));
    if (condition === 'LDPS') set.add('FILL_FIDELITY');
    if (condition === 'ROUTINE') set.add('FILL_ROUTINE_PRACTICE');
  }

  if (user.role === 'TEACHER') {
    ['VIEW_DASHBOARD', 'VIEW_SCHOOLS',
     'FILL_ATTENDANCE', 'FILL_ASSESSMENT',
     'FILL_QUESTIONNAIRE'].forEach(p => set.add(p as Permission));
  }

  return set;
}

export function can(user: User | null, perm: Permission): boolean {
  return permissionsFor(user).has(perm);
}