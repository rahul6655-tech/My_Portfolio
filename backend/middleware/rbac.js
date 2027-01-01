const ROLES = ['super_admin', 'admin', 'editor', 'viewer'];

const PERMISSIONS = {
  super_admin: new Set([
    'dashboard:read',
    'projects:write',
    'skills:write',
    'experience:write',
    'education:write',
    'profile:write',
    'messages:read',
    'messages:write',
    'messages:delete',
    'uploads:write',
    'security:manage',
    'metrics:read',
  ]),
  admin: new Set([
    'dashboard:read',
    'projects:write',
    'skills:write',
    'experience:write',
    'education:write',
    'profile:write',
    'messages:read',
    'messages:write',
    'messages:delete',
    'uploads:write',
    'security:manage',
    'metrics:read',
  ]),
  editor: new Set([
    'dashboard:read',
    'projects:write',
    'skills:write',
    'experience:write',
    'education:write',
    'profile:write',
    'messages:read',
    'uploads:write',
  ]),
  viewer: new Set([
    'dashboard:read',
    'messages:read',
  ]),
};

function hasPermission(role, permission) {
  const perms = PERMISSIONS[role];
  return Boolean(perms && perms.has(permission));
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const role = req.adminUser?.role;
    if (!role || !allowedRoles.includes(role)) {
      return res.status(403).json({ error: 'Insufficient role for this action.' });
    }
    return next();
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    const role = req.adminUser?.role;
    if (!hasPermission(role, permission)) {
      return res.status(403).json({ error: `Missing required permission: ${permission}` });
    }
    return next();
  };
}

module.exports = {
  ROLES,
  PERMISSIONS,
  hasPermission,
  requireRole,
  requirePermission,
};
