import {
  AuditLogEntry,
  SafeStaffUser,
  StaffAccount,
  StaffRole,
} from "@/types/store";

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export interface AdminCreateAccountInput {
  fullName: string;
  email: string;
  phone: string;
  code: string;
  role: "STAFF" | "SM";
  password: string;
}

export function executeAdminCreateAccount(params: {
  accounts: StaffAccount[];
  input: AdminCreateAccountInput;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      created: StaffAccount;
      nextAccounts: StaffAccount[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { accounts, input, actor } = params;

  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const code = input.code.trim().toUpperCase();
  const password = input.password.trim();

  if (!fullName || !email || !code || !password) {
    return {
      ok: false,
      message: "Vui lòng điền đầy đủ Họ tên, Mã NV, Email và Mật khẩu.",
    };
  }
  if (password.length < 3) {
    return { ok: false, message: "Mật khẩu phải có tối thiểu 3 ký tự." };
  }
  if (accounts.some((a) => a.email.toLowerCase() === email)) {
    return { ok: false, message: `Email ${email} đã tồn tại trong hệ thống.` };
  }
  if (accounts.some((a) => a.code.toUpperCase() === code)) {
    return { ok: false, message: `Mã nhân viên ${code} đã tồn tại.` };
  }

  const nowIso = new Date().toISOString();
  const created: StaffAccount = {
    id: makeUid(input.role === "SM" ? "sm" : "staff"),
    code,
    fullName,
    email,
    phone: phone || "—",
    role: input.role,
    active: true,
    password,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const roleLabel = input.role === "SM" ? "Storage Manager" : "Staff";
  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "ADMIN_ACCOUNT_CREATED",
    targetId: created.code,
    summary: `Tạo tài khoản mới ${created.fullName} (${created.email}) với quyền ${roleLabel}.`,
  };

  return {
    ok: true,
    created,
    nextAccounts: [created, ...accounts],
    auditEntry,
  };
}

export function executeAdminUpdateAccountRole(params: {
  accounts: StaffAccount[];
  accountId: string;
  nextRole: "STAFF" | "SM";
  actor: SafeStaffUser;
}):
  | { ok: true; nextAccounts: StaffAccount[]; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { accounts, accountId, nextRole, actor } = params;
  const target = accounts.find((a) => a.id === accountId);
  if (!target) return { ok: false, message: "Không tìm thấy tài khoản." };
  if (target.role === "ADMIN") {
    return { ok: false, message: "Không thể thay đổi quyền của tài khoản Admin." };
  }
  if (target.role === nextRole) {
    return { ok: false, message: "Tài khoản đã ở phân quyền này." };
  }

  const nowIso = new Date().toISOString();
  const nextAccounts = accounts.map((a) =>
    a.id === accountId ? { ...a, role: nextRole as StaffRole, updatedAt: nowIso } : a
  );

  const roleLabel = nextRole === "SM" ? "Storage Manager" : "Staff";
  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "ADMIN_ACCOUNT_ROLE_UPDATED",
    targetId: target.code,
    summary: `Đổi phân quyền tài khoản ${target.fullName} (${target.code}) sang ${roleLabel}.`,
  };

  return { ok: true, nextAccounts, auditEntry };
}

export function executeAdminResetPassword(params: {
  accounts: StaffAccount[];
  accountId: string;
  newPassword: string;
  actor: SafeStaffUser;
}):
  | { ok: true; nextAccounts: StaffAccount[]; auditEntry: AuditLogEntry }
  | { ok: false; message: string } {
  const { accounts, accountId, newPassword, actor } = params;
  const target = accounts.find((a) => a.id === accountId);
  if (!target) return { ok: false, message: "Không tìm thấy tài khoản." };

  const cleanPwd = newPassword.trim();
  if (cleanPwd.length < 3) {
    return { ok: false, message: "Mật khẩu mới phải có tối thiểu 3 ký tự." };
  }

  const nowIso = new Date().toISOString();
  const nextAccounts = accounts.map((a) =>
    a.id === accountId ? { ...a, password: cleanPwd, updatedAt: nowIso } : a
  );

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: "ADMIN_ACCOUNT_PASSWORD_RESET",
    targetId: target.code,
    summary: `Cấp lại mật khẩu cho tài khoản ${target.fullName} (${target.email}).`,
  };

  return { ok: true, nextAccounts, auditEntry };
}

export function executeAdminToggleAccountLock(params: {
  accounts: StaffAccount[];
  accountId: string;
  reason?: string;
  actor: SafeStaffUser;
}):
  | {
      ok: true;
      locked: boolean;
      nextAccounts: StaffAccount[];
      auditEntry: AuditLogEntry;
    }
  | { ok: false; message: string } {
  const { accounts, accountId, reason, actor } = params;
  const target = accounts.find((a) => a.id === accountId);
  if (!target) return { ok: false, message: "Không tìm thấy tài khoản." };
  if (target.id === actor.id) {
    return { ok: false, message: "Không thể tự khóa tài khoản Admin đang đăng nhập." };
  }

  const nextActive = !target.active;
  const nowIso = new Date().toISOString();
  const nextAccounts = accounts.map((a) =>
    a.id === accountId ? { ...a, active: nextActive, updatedAt: nowIso } : a
  );

  const auditEntry: AuditLogEntry = {
    id: makeUid("aud"),
    timestamp: nowIso,
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    actionType: nextActive ? "ADMIN_ACCOUNT_UNLOCKED" : "ADMIN_ACCOUNT_LOCKED",
    targetId: target.code,
    reason: reason?.trim() || undefined,
    summary: nextActive
      ? `Mở khóa tài khoản ${target.fullName} (${target.code}).`
      : `Khóa tài khoản ${target.fullName} (${target.code}) — chặn quyền đăng nhập.`,
  };

  return {
    ok: true,
    locked: !nextActive,
    nextAccounts,
    auditEntry,
  };
}
