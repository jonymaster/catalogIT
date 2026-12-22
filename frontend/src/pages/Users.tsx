import { RecordDialog } from "../components/RecordDialog";
import { useListLayout } from "../hooks/useListLayout";
import { MobileCards, MobileListControls } from "../components/MobileList";
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { Badge } from "../components/Badge";
import { PageTransition } from "../components/PageTransition";
import { SearchInput } from "../components/SearchInput";
import type { Column } from "../components/DataTable";
import { DataTable } from "../components/DataTable";
import { Monogram } from "../components/ui/Monogram";
import { useToast } from "../context/useToast";
import { PERMISSION_FINANCIAL_VIEW, PERMISSION_HARDWARE_VIEW } from "../constants/permissions";
import type { ProvisioningSource, User } from "../types/models";

const ROLES = ["admin", "editor", "viewer"] as const;

function formatApiError(err: unknown): string {
  const ax = err as {
    response?: { data?: { detail?: string | { message?: string } } };
  };
  const d = ax.response?.data?.detail;
  if (typeof d === "string") return d;
  if (d && typeof d === "object" && typeof d.message === "string") return d.message;
  return "Request failed.";
}

function sourceBadge(src: ProvisioningSource) {
  if (src === "local") return <Badge color="gray">Manual</Badge>;
  if (src === "scim") return <Badge color="blue">SCIM</Badge>;
  return <Badge color="purple">OIDC</Badge>;
}

function userMonogramName(u: User): string {
  const dn = u.display_name?.trim();
  if (dn) return dn;
  return `${u.first_name} ${u.last_name}`.trim() || u.email;
}

function userListFullName(u: User): string {
  return `${u.first_name} ${u.last_name}`.trim();
}

const peopleFields = [
  { key: "name", label: "Name", filterType: "text", read: userMonogramName },
  { key: "role", label: "Role", filterType: "select", read: (u: User) => u.role, getFilterOptions: () => [...ROLES] },
  { key: "status", label: "Status", filterType: "select", read: (u: User) => u.is_active ? "Active" : "Inactive", getFilterOptions: () => ["Active", "Inactive"] },
  { key: "department", label: "Department", filterType: "text", read: (u: User) => u.department ?? "" },
] as const;

export function Users() {
  const layout = useListLayout();
  const [filters, setFilters] = useState<Record<string, string | string[]>>({});
  const [sort, setSort] = useState<{ key: string | null; direction: "asc" | "desc" | null }>({ key: null, direction: null });
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    display_name: "",
    department: "",
    role: "viewer" as (typeof ROLES)[number],
    password: "",
    must_reset_password: false,
    financial_view: false,
    hardware_view: false,
  });
  const [creating, setCreating] = useState(false);

  function loadUsers() {
    return client.get<User[]>("/api/settings/users/").then((r) => setUsers(r.data));
  }

  useEffect(() => {
    loadUsers().finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const matches = !search ? users : users.filter(
      (u) =>
        u.first_name.toLowerCase().includes(q) ||
        u.last_name.toLowerCase().includes(q) ||
        (u.display_name ?? "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department ?? "").toLowerCase().includes(q),
    );
    if (!layout.mobile) return matches;
    const result = matches.filter((user) => peopleFields.every(({ key, read }) => {
      const value = filters[key];
      if (!value?.length) return true;
      return Array.isArray(value) ? value.includes(read(user))
        : read(user).toLowerCase().includes(value.trim().toLowerCase());
    }));
    const field = peopleFields.find((f) => f.key === sort.key);
    if (field) result.sort((a, b) => field.read(a).localeCompare(field.read(b)) * (sort.direction === "desc" ? -1 : 1));
    return result;
  }, [users, search, layout.mobile, filters, sort]);

  const columns = useMemo<Column<User>[]>(
    () => [
      {
        key: "name",
        header: "Name",
        render: (user) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <Monogram name={userMonogramName(user)} seed={user.id} size={26} />
            <Link to={`/users/${user.id}`} className="hlink min-w-0 truncate text-fg">
              {userListFullName(user)}
            </Link>
          </div>
        ),
      },
      {
        key: "email",
        header: "Email",
        render: (user) => (
          <span className="whitespace-nowrap text-gray-500 dark:text-gray-400">{user.email}</span>
        ),
      },
      {
        key: "department",
        header: "Department",
        render: (user) => (
          <span className="text-gray-500 dark:text-gray-400">{user.department || "—"}</span>
        ),
      },
      {
        key: "source",
        header: "Source",
        render: (user) => sourceBadge(user.provisioning_source),
      },
      {
        key: "role",
        header: "Role",
        render: (user) => (
          <span className="text-sm text-gray-700 dark:text-gray-200">{user.role}</span>
        ),
      },
      {
        key: "financial_view",
        header: "Financial view",
        render: (user) => {
          const financialView =
            user.permissions?.includes(PERMISSION_FINANCIAL_VIEW) ?? false;
          if (user.role === "admin") {
            return <span className="text-xs text-gray-400">—</span>;
          }
          return (
            <Badge color={financialView ? "blue" : "gray"}>
              {financialView ? "Yes" : "No"}
            </Badge>
          );
        },
      },
      {
        key: "hardware_view",
        header: "Hardware view",
        render: (user) => {
          const hardwareView =
            user.permissions?.includes(PERMISSION_HARDWARE_VIEW) ?? false;
          if (user.role === "admin") {
            return <span className="text-xs text-gray-400">—</span>;
          }
          return (
            <Badge color={hardwareView ? "blue" : "gray"}>
              {hardwareView ? "Yes" : "No"}
            </Badge>
          );
        },
      },
      {
        key: "status",
        header: "Status",
        render: (user) => (
          <Badge color={user.is_active ? "green" : "red"}>
            {user.is_active ? "Active" : "Inactive"}
          </Badge>
        ),
      },
      {
        key: "renewal_emails",
        header: "Renewal emails",
        render: (user) => (
          <Badge color={user.receive_renewal_notifications ?? true ? "green" : "gray"}>
            {user.receive_renewal_notifications ?? true ? "On" : "Off"}
          </Badge>
        ),
      },
    ],
    [],
  );

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (createForm.password.length < 8) {
      showToast({ type: "error", text: "Password must be at least 8 characters." });
      return;
    }
    setCreating(true);
    try {
      const createBody: Record<string, unknown> = {
        email: createForm.email.trim(),
        first_name: createForm.first_name.trim(),
        last_name: createForm.last_name.trim(),
        display_name: createForm.display_name.trim() || null,
        department: createForm.department.trim() || null,
        role: createForm.role,
        password: createForm.password,
        must_reset_password: createForm.must_reset_password,
      };
      if (createForm.role !== "admin") {
        const perms: string[] = [];
        if (createForm.financial_view) perms.push(PERMISSION_FINANCIAL_VIEW);
        if (createForm.hardware_view) perms.push(PERMISSION_HARDWARE_VIEW);
        createBody.permissions = perms;
      }
      await client.post<User>("/api/settings/users/", createBody);
      await loadUsers();
      setCreateOpen(false);
      setCreateForm({
        email: "",
        first_name: "",
        last_name: "",
        display_name: "",
        department: "",
        role: "viewer",
        password: "",
        must_reset_password: false,
        financial_view: false,
        hardware_view: false,
      });
      showToast({ type: "success", text: "User created." });
    } catch (err: unknown) {
      showToast({ type: "error", text: formatApiError(err) });
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
    <PageTransition>
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 max-md:grid max-md:grid-cols-[1fr_auto] max-md:items-center max-md:gap-2">
        <div className="max-md:contents">
          <h1
            className="text-fg"
            style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em", margin: 0 }}
          >
            People
          </h1>
          <p className="mt-1 text-[13px] text-fg-3 max-md:col-span-2 max-md:mt-0">
            Manage user roles and access. {users.length} user
            {users.length !== 1 ? "s" : ""}.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 max-md:row-start-1 max-md:col-start-2 max-md:[&_button]:min-h-10">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
          >
            Add user
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>
      ) : (
        <>
          <div className="mb-4 md:max-w-sm">
            <SearchInput
              value={search}
              onChange={setSearch}
              inputClassName="max-md:min-h-11 max-md:text-base"
              placeholder="Search users..."
            />
          </div>
          {layout.mobile && (
            <div className="mb-4 space-y-2">
              <MobileListControls {...layout} fields={[...peopleFields]} rows={users}
                filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} />
              <div className="flex items-center justify-between text-xs text-fg-3">
                <span>{filtered.length} / {users.length} users</span>
                {(search || sort.key || Object.values(filters).some((v) => v.length)) && (
                  <button type="button" className="min-h-10 text-accent" onClick={() => {
                    setSearch("");
                    setFilters({});
                    setSort({ key: null, direction: null });
                  }}>Clear all filters</button>
                )}
              </div>
            </div>
          )}
          {layout.mobile && !layout.table ? (
            <MobileCards rows={filtered} render={(user) => (
              <Link to={`/users/${user.id}`} className="block h-full space-y-2 rounded-lg border border-border bg-surface p-4 shadow-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <Monogram name={userMonogramName(user)} seed={user.id} size={30} />
                  {userListFullName(user) || user.display_name || user.email}
                </div>
                <p className="text-fg-2">{user.email}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-fg-3">
                  <Badge color={user.is_active ? "green" : "red"}>{user.is_active ? "Active" : "Inactive"}</Badge>
                  <span className="capitalize">{user.role}</span>
                  {user.department}
                </div>
              </Link>
            )} />
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              striped
              primaryColumnKey="name"
            />
          )}
        </>
      )}
    </div>
    </PageTransition>

      {createOpen && (
        <RecordDialog
          busy={creating}
          onDismiss={() => setCreateOpen(false)}
          titleId="create-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
        >
          <div
            className="my-auto max-h-[min(90vh,calc(100dvh-2rem))] w-full max-w-lg overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-700 dark:bg-gray-900"
          >
            <h2 id="create-user-title" className="text-lg font-medium text-gray-900 dark:text-gray-100">
              Add user
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Creates a manually provisioned account (local password).
            </p>
            <form onSubmit={submitCreate} className="mt-4 space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Email</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm((c) => ({ ...c, email: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">First name</label>
                  <input
                    required
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm((c) => ({ ...c, first_name: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Last name</label>
                  <input
                    required
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm((c) => ({ ...c, last_name: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Display name</label>
                  <input
                    value={createForm.display_name}
                    onChange={(e) => setCreateForm((c) => ({ ...c, display_name: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Department</label>
                  <input
                    value={createForm.department}
                    onChange={(e) => setCreateForm((c) => ({ ...c, department: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => {
                      const role = e.target.value as (typeof ROLES)[number];
                      setCreateForm((c) => ({
                        ...c,
                        role,
                        financial_view: role === "admin" ? false : c.financial_view,
                        hardware_view: role === "admin" ? false : c.hardware_view,
                      }));
                    }}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                {createForm.role !== "admin" && (
                  <div className="md:col-span-2 space-y-2">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={createForm.financial_view}
                        onChange={(e) =>
                          setCreateForm((c) => ({ ...c, financial_view: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-gray-300 dark:border-gray-600"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-200">
                        Financial view (IT Financial Report and dashboard cost data)
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={createForm.hardware_view}
                        onChange={(e) =>
                          setCreateForm((c) => ({ ...c, hardware_view: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-gray-300 dark:border-gray-600"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-200">
                        Hardware view (inventory, assignments, hardware reference data)
                      </span>
                    </label>
                  </div>
                )}
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-200">Initial password</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={createForm.password}
                    onChange={(e) => setCreateForm((c) => ({ ...c, password: e.target.value }))}
                    className="mt-0.5 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2 md:col-span-2">
                  <input
                    id="must_reset"
                    type="checkbox"
                    checked={createForm.must_reset_password}
                    onChange={(e) =>
                      setCreateForm((c) => ({ ...c, must_reset_password: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 dark:border-gray-600"
                  />
                  <label htmlFor="must_reset" className="text-sm text-gray-700 dark:text-gray-200">
                    Require password change on first sign-in
                  </label>
                </div>
              </div>
              <div className="dialog-actions flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-md border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </RecordDialog>
      )}
    </>
  );
}
