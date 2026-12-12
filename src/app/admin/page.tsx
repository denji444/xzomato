"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AdminRestaurant = { _id: string; name: string; slug: string; isOpen: boolean };
type RelatedRecord = { _id: string; name: string };
type RelatedUser = RelatedRecord & { email: string };
type RelatedRestaurant = RelatedRecord & { slug: string };
type AdminOrder = {
  _id: string; orderNumber: string; status: string; totalAmount: number; createdAt: string;
  archivedAt?: string | null; deliveryAddress: { address: string; lat: number; lng: number };
  cookingInstructions?: string; restaurantId: RelatedRestaurant | string; userId: RelatedUser | string;
};
type AdminMenuItem = {
  _id: string; restaurantId: { _id: string; name: string } | string; name: string; category: string;
  price: number; description: string; image: string; isVeg: boolean; isBestseller: boolean; isAvailable: boolean;
};
type AdminUser = { _id: string; name: string; email: string; phone?: string; role: "customer" | "admin"; isActive?: boolean };
type AdminEmployee = { _id: string; name: string; email?: string; phone: string; position: string; notes?: string; isActive: boolean };
type Tab = "orders" | "users" | "menu" | "employees" | "restaurants";
const statuses = ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
const categories = ["Recommended", "Starters", "Mains", "Combos", "Beverages", "Desserts"];
const tabs: { id: Tab; label: string }[] = [
  { id: "orders", label: "Orders" }, { id: "users", label: "Accounts" }, { id: "menu", label: "Menu" },
  { id: "employees", label: "Employees" }, { id: "restaurants", label: "Restaurants" },
];
const relatedId = (value: RelatedRecord | string) => typeof value === "string" ? value : value._id;
const relatedName = (value: RelatedRecord | string) => typeof value === "string" ? "Unknown" : value.name;

export default function AdminPage() {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [orderForm, setOrderForm] = useState({ id: "", userId: "", restaurantId: "", address: "", lat: "31.52", lng: "74.358", instructions: "" });
  const [orderQuantities, setOrderQuantities] = useState<Record<string, number>>({});
  const [menuForm, setMenuForm] = useState({ id: "", restaurantId: "", name: "", category: "Mains", price: "", description: "", image: "/images/menu/item-1.jpg", isVeg: false, isBestseller: false });
  const [userForm, setUserForm] = useState({ id: "", name: "", email: "", phone: "", role: "customer" as "customer" | "admin", password: "" });
  const [employeeForm, setEmployeeForm] = useState({ id: "", name: "", email: "", phone: "", position: "Rider", notes: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin");
    const data = await response.json();
    if (response.status === 401 || response.status === 403) { router.push("/login?next=/admin"); return; }
    if (!response.ok) throw new Error(data.error || "Could not load admin panel.");
    setRestaurants(data.restaurants);
    setOrders(data.orders);
    setMenuItems(data.menuItems);
    setUsers(data.users);
    setEmployees(data.employees);
    setOrderForm((current) => ({
      ...current,
      userId: current.userId || data.users.find((user: AdminUser) => user.role === "customer" && user.isActive !== false)?._id || "",
      restaurantId: current.restaurantId || data.restaurants[0]?._id || "",
    }));
    setMenuForm((current) => ({ ...current, restaurantId: current.restaurantId || data.restaurants[0]?._id || "" }));
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => { load().catch((reason: Error) => setError(reason.message)); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function mutate(url: string, method: string, message: string, body?: unknown) {
    setError("");
    setSaved("");
    setBusy(true);
    try {
      const response = await fetch(url, {
        method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json();
      if (response.status === 401 || response.status === 403) { router.push("/login?next=/admin"); return false; }
      if (!response.ok) throw new Error(data.error || "Could not save this change.");
      setSaved(message);
      await load();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this change.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveOrder(event: FormEvent) {
    event.preventDefault();
    const body = orderForm.id
      ? { address: orderForm.address, lat: Number(orderForm.lat), lng: Number(orderForm.lng), instructions: orderForm.instructions }
      : {
        userId: orderForm.userId, restaurantId: orderForm.restaurantId,
        items: Object.entries(orderQuantities).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({ id, quantity })),
        address: orderForm.address, lat: Number(orderForm.lat), lng: Number(orderForm.lng), instructions: orderForm.instructions,
      };
    const ok = await mutate(orderForm.id ? `/api/admin/orders/${orderForm.id}` : "/api/admin/orders", orderForm.id ? "PATCH" : "POST", orderForm.id ? "Order updated." : "Order created.", body);
    if (ok && !orderForm.id) {
      setOrderQuantities({});
      setOrderForm((current) => ({ ...current, address: "", instructions: "" }));
    }
  }

  async function saveMenuItem(event: FormEvent) {
    event.preventDefault();
    const { id, ...fields } = menuForm;
    const body = { ...fields, price: Number(menuForm.price) };
    const ok = await mutate(id ? `/api/admin/menu/${id}` : "/api/admin/menu", id ? "PATCH" : "POST", id ? "Menu item updated." : "Menu item added.", body);
    if (ok) setMenuForm((current) => ({ ...current, id: "", name: "", price: "", description: "", isVeg: false, isBestseller: false }));
  }

  async function saveUser(event: FormEvent) {
    event.preventDefault();
    const { id, ...fields } = userForm;
    const body: Record<string, string> = { ...fields };
    if (id && !body.password) delete body.password;
    const ok = await mutate(id ? `/api/admin/users/${id}` : "/api/admin/users", id ? "PATCH" : "POST", id ? "Account updated." : "Account created.", body);
    if (ok) setUserForm({ id: "", name: "", email: "", phone: "", role: "customer", password: "" });
  }

  async function saveEmployee(event: FormEvent) {
    event.preventDefault();
    const { id, ...fields } = employeeForm;
    const ok = await mutate(id ? `/api/admin/employees/${id}` : "/api/admin/employees", id ? "PATCH" : "POST", id ? "Employee profile updated." : "Employee profile created.", fields);
    if (ok) setEmployeeForm({ id: "", name: "", email: "", phone: "", position: "Rider", notes: "" });
  }

  const orderMenu = useMemo(() => menuItems.filter((item) => relatedId(item.restaurantId) === orderForm.restaurantId && item.isAvailable), [menuItems, orderForm.restaurantId]);
  const activeCustomers = users.filter((user) => user.role === "customer" && user.isActive !== false);

  async function signOut() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  function editOrder(order: AdminOrder) {
    setActiveTab("orders");
    setOrderForm({
      id: order._id,
      userId: relatedId(order.userId),
      restaurantId: relatedId(order.restaurantId),
      address: order.deliveryAddress?.address || "",
      lat: String(order.deliveryAddress?.lat ?? 31.52),
      lng: String(order.deliveryAddress?.lng ?? 74.358),
      instructions: order.cookingInstructions || "",
    });
  }

  return (
    <main className="container page-head admin-page">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Manager</div>
      <span className="eyebrow">Restaurant tools</span>
      <h1 className="section-title">The control room.</h1>
      <p className="muted admin-intro">Manage orders, accounts, menus, restaurant availability, and staff profiles. Archived records remain available to restore.</p>
      {error && <p className="error-box" role="alert">{error}</p>}
      {saved && <p className="success-box" role="status">{saved}</p>}
      <nav className="admin-tabs" aria-label="Admin sections">
        {tabs.map((tab) => <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>)}
      </nav>

      {activeTab === "orders" && <div className="admin-content-grid">
        <section className="panel admin-record-panel">
          <div className="admin-section-heading"><h2>Orders <span className="muted">({orders.length})</span></h2><span className="muted">Create, update status/details, or archive</span></div>
          {orders.length ? <div className="admin-record-list">{orders.map((order) => {
            const archived = Boolean(order.archivedAt);
            return <article className={`admin-record ${archived ? "archived" : ""}`} key={order._id}>
              <div className="admin-record-heading"><div><b>{order.orderNumber}</b><small>{relatedName(order.restaurantId)} · {relatedName(order.userId)} · Rs. {order.totalAmount.toLocaleString()}</small></div><span className="status-pill">{archived ? "Archived" : order.status}</span></div>
              <small className="admin-record-detail">{order.deliveryAddress?.address || "Address not set"} · {new Date(order.createdAt).toLocaleDateString()}</small>
              <div className="admin-record-actions">
                {!archived && <select aria-label={`Update status for ${order.orderNumber}`} value={order.status} onChange={(event) => void mutate(`/api/admin/orders/${order._id}`, "PATCH", "Order status updated.", { status: event.target.value })}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>}
                {!archived && <button className="btn-outline" onClick={() => editOrder(order)}>Edit details</button>}
                {archived ? <button className="btn-outline" onClick={() => void mutate(`/api/admin/orders/${order._id}`, "PATCH", "Order restored.", { archived: false })}>Restore</button>
                  : <button className="btn-outline danger-outline" onClick={() => void mutate(`/api/admin/orders/${order._id}`, "DELETE", "Order archived.")}>Archive</button>}
                <Link className="btn-outline" href={`/orders/${order._id}`}>Track</Link>
              </div>
            </article>;
          })}</div> : <p className="muted">No orders are in the system yet.</p>}
        </section>
        <section className="panel">
          <h2>{orderForm.id ? "Edit order details" : "Create an order"}</h2>
          <form onSubmit={(event) => void saveOrder(event)}>
            {!orderForm.id && <>
              <div className="form-field"><label className="label" htmlFor="order-customer">Customer</label><select className="input" id="order-customer" required value={orderForm.userId} onChange={(event) => setOrderForm({ ...orderForm, userId: event.target.value })}><option value="">Select customer</option>{activeCustomers.map((user) => <option key={user._id} value={user._id}>{user.name} · {user.email}</option>)}</select></div>
              <div className="form-field"><label className="label" htmlFor="order-restaurant">Restaurant</label><select className="input" id="order-restaurant" required value={orderForm.restaurantId} onChange={(event) => { setOrderForm({ ...orderForm, restaurantId: event.target.value }); setOrderQuantities({}); }}><option value="">Select restaurant</option>{restaurants.map((restaurant) => <option key={restaurant._id} value={restaurant._id}>{restaurant.name}</option>)}</select></div>
              <div className="admin-menu-quantities"><b>Items and quantities</b>{orderMenu.map((item) => <label key={item._id}><span>{item.name} · Rs. {item.price}</span><input aria-label={`${item.name} quantity`} type="number" min="0" max="20" value={orderQuantities[item._id] || 0} onChange={(event) => setOrderQuantities({ ...orderQuantities, [item._id]: Math.max(0, Math.min(20, Number(event.target.value))) })} /></label>)}{orderMenu.length === 0 && <small className="muted">No available menu items for this restaurant.</small>}</div>
            </>}
            <div className="form-field"><label className="label" htmlFor="order-address">Delivery address</label><input id="order-address" className="input" required maxLength={300} value={orderForm.address} onChange={(event) => setOrderForm({ ...orderForm, address: event.target.value })} /></div>
            <div className="admin-form-row"><div className="form-field"><label className="label" htmlFor="order-lat">Latitude</label><input id="order-lat" className="input" type="number" step="any" min="-90" max="90" required value={orderForm.lat} onChange={(event) => setOrderForm({ ...orderForm, lat: event.target.value })} /></div><div className="form-field"><label className="label" htmlFor="order-lng">Longitude</label><input id="order-lng" className="input" type="number" step="any" min="-180" max="180" required value={orderForm.lng} onChange={(event) => setOrderForm({ ...orderForm, lng: event.target.value })} /></div></div>
            <div className="form-field"><label className="label" htmlFor="order-instructions">Cooking instructions</label><textarea id="order-instructions" className="input" rows={2} maxLength={400} value={orderForm.instructions} onChange={(event) => setOrderForm({ ...orderForm, instructions: event.target.value })} /></div>
            <button className="btn" disabled={busy || (!orderForm.id && (!orderForm.userId || !orderForm.restaurantId || !Object.values(orderQuantities).some((quantity) => quantity > 0)))}>{orderForm.id ? "Save order changes" : "Create order"}</button>
            {orderForm.id && <button className="btn-outline admin-cancel-edit" type="button" onClick={() => setOrderForm((current) => ({ ...current, id: "", address: "", instructions: "" }))}>Cancel editing</button>}
          </form>
        </section>
      </div>}

      {activeTab === "users" && <div className="admin-content-grid">
        <section className="panel admin-record-panel"><div className="admin-section-heading"><h2>Accounts <span className="muted">({users.length})</span></h2><span className="muted">Passwords are never shown</span></div>
          <div className="admin-record-list">{users.map((user) => <article className={`admin-record ${user.isActive === false ? "archived" : ""}`} key={user._id}>
            <div className="admin-record-heading"><div><b>{user.name}</b><small>{user.email} · {user.phone || "No phone"} · {user.role}</small></div><span className="status-pill">{user.isActive === false ? "Inactive" : "Active"}</span></div>
            <div className="admin-record-actions"><button className="btn-outline" onClick={() => setUserForm({ id: user._id, name: user.name, email: user.email, phone: user.phone || "", role: user.role, password: "" })}>Edit</button>
              {user.isActive === false ? <button className="btn-outline" onClick={() => void mutate(`/api/admin/users/${user._id}`, "PATCH", "Account restored.", { isActive: true })}>Restore</button>
                : <button className="btn-outline danger-outline" onClick={() => void mutate(`/api/admin/users/${user._id}`, "DELETE", "Account deactivated.")}>Deactivate</button>}
            </div>
          </article>)}</div>
        </section>
        <section className="panel"><h2>{userForm.id ? "Edit account" : "Create account"}</h2>
          <form onSubmit={(event) => void saveUser(event)}>
            <div className="form-field"><label className="label" htmlFor="user-name">Name</label><input id="user-name" className="input" required maxLength={80} value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="user-email">Email</label><input id="user-email" className="input" type="email" required value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="user-phone">Phone</label><input id="user-phone" className="input" maxLength={40} value={userForm.phone} onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="user-role">Role</label><select id="user-role" className="input" value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value as "customer" | "admin" })}><option value="customer">Customer</option><option value="admin">Admin</option></select></div>
            <div className="form-field"><label className="label" htmlFor="user-password">{userForm.id ? "Reset password (optional)" : "Temporary password"}</label><input id="user-password" className="input" type="password" minLength={8} required={!userForm.id} value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} /></div>
            <button className="btn" disabled={busy}>{userForm.id ? "Save account" : "Create account"}</button>
            {userForm.id && <button className="btn-outline admin-cancel-edit" type="button" onClick={() => setUserForm({ id: "", name: "", email: "", phone: "", role: "customer", password: "" })}>Cancel editing</button>}
          </form>
        </section>
      </div>}

      {activeTab === "menu" && <div className="admin-content-grid">
        <section className="panel admin-record-panel"><div className="admin-section-heading"><h2>Menu items <span className="muted">({menuItems.length})</span></h2><span className="muted">Unavailable items are archived; restore to sell again</span></div>
          <div className="admin-record-list">{menuItems.map((item) => <article className={`admin-record ${item.isAvailable === false ? "archived" : ""}`} key={item._id}>
            <div className="admin-record-heading"><div><b>{item.name}</b><small>{relatedName(item.restaurantId)} · {item.category} · Rs. {item.price}</small></div><span className="status-pill">{item.isAvailable === false ? "Archived" : "Available"}</span></div>
            <div className="admin-record-actions"><button className="btn-outline" onClick={() => setMenuForm({ id: item._id, restaurantId: relatedId(item.restaurantId), name: item.name, category: item.category, price: String(item.price), description: item.description || "", image: item.image || "/images/menu/item-1.jpg", isVeg: item.isVeg, isBestseller: item.isBestseller })}>Edit</button>
              {item.isAvailable === false ? <button className="btn-outline" onClick={() => void mutate(`/api/admin/menu/${item._id}`, "PATCH", "Menu item restored.", { isAvailable: true })}>Restore</button>
                : <button className="btn-outline danger-outline" onClick={() => void mutate(`/api/admin/menu/${item._id}`, "DELETE", "Menu item archived.")}>Archive</button>}
            </div>
          </article>)}</div>
        </section>
        <section className="panel"><h2>{menuForm.id ? "Edit menu item" : "Add a menu item"}</h2>
          <form onSubmit={(event) => void saveMenuItem(event)}>
            <div className="form-field"><label className="label" htmlFor="menu-restaurant">Restaurant</label><select className="input" id="menu-restaurant" required value={menuForm.restaurantId} onChange={(event) => setMenuForm({ ...menuForm, restaurantId: event.target.value })}>{restaurants.map((restaurant) => <option key={restaurant._id} value={restaurant._id}>{restaurant.name}</option>)}</select></div>
            <div className="form-field"><label className="label" htmlFor="menu-name">Item name</label><input id="menu-name" className="input" required maxLength={100} value={menuForm.name} onChange={(event) => setMenuForm({ ...menuForm, name: event.target.value })} /></div>
            <div className="admin-form-row"><div className="form-field"><label className="label" htmlFor="menu-category">Category</label><select id="menu-category" className="input" value={menuForm.category} onChange={(event) => setMenuForm({ ...menuForm, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="form-field"><label className="label" htmlFor="menu-price">Price (Rs.)</label><input id="menu-price" className="input" type="number" min="0" step="1" required value={menuForm.price} onChange={(event) => setMenuForm({ ...menuForm, price: event.target.value })} /></div></div>
            <div className="form-field"><label className="label" htmlFor="menu-description">Description</label><input id="menu-description" className="input" maxLength={250} value={menuForm.description} onChange={(event) => setMenuForm({ ...menuForm, description: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="menu-image">Static image path</label><input id="menu-image" className="input" pattern="^/images/menu/.+" required value={menuForm.image} onChange={(event) => setMenuForm({ ...menuForm, image: event.target.value })} /></div>
            <label className="toggle-label"><input type="checkbox" checked={menuForm.isVeg} onChange={(event) => setMenuForm({ ...menuForm, isVeg: event.target.checked })} /> Vegetarian</label>
            <label className="toggle-label admin-checkbox"><input type="checkbox" checked={menuForm.isBestseller} onChange={(event) => setMenuForm({ ...menuForm, isBestseller: event.target.checked })} /> Bestseller</label>
            <button className="btn admin-submit" disabled={busy}>{menuForm.id ? "Save menu item" : "Add menu item"}</button>
            {menuForm.id && <button className="btn-outline admin-cancel-edit" type="button" onClick={() => setMenuForm((current) => ({ ...current, id: "", name: "", price: "", description: "" }))}>Cancel editing</button>}
          </form>
        </section>
      </div>}

      {activeTab === "employees" && <div className="admin-content-grid">
        <section className="panel admin-record-panel"><div className="admin-section-heading"><h2>Employee profiles <span className="muted">({employees.length})</span></h2><span className="muted">Profiles only; employees do not log in</span></div>
          <div className="admin-record-list">{employees.map((employee) => <article className={`admin-record ${!employee.isActive ? "archived" : ""}`} key={employee._id}>
            <div className="admin-record-heading"><div><b>{employee.name}</b><small>{employee.position} · {employee.phone} · {employee.email || "No email"}</small></div><span className="status-pill">{employee.isActive ? "Active" : "Archived"}</span></div>
            {employee.notes && <small className="admin-record-detail">{employee.notes}</small>}
            <div className="admin-record-actions"><button className="btn-outline" onClick={() => setEmployeeForm({ id: employee._id, name: employee.name, email: employee.email || "", phone: employee.phone, position: employee.position, notes: employee.notes || "" })}>Edit</button>
              {employee.isActive ? <button className="btn-outline danger-outline" onClick={() => void mutate(`/api/admin/employees/${employee._id}`, "DELETE", "Employee profile archived.")}>Archive</button>
                : <button className="btn-outline" onClick={() => void mutate(`/api/admin/employees/${employee._id}`, "PATCH", "Employee profile restored.", { isActive: true })}>Restore</button>}
            </div>
          </article>)}</div>
        </section>
        <section className="panel"><h2>{employeeForm.id ? "Edit employee profile" : "Add an employee"}</h2>
          <form onSubmit={(event) => void saveEmployee(event)}>
            <div className="form-field"><label className="label" htmlFor="employee-name">Name</label><input id="employee-name" className="input" required maxLength={80} value={employeeForm.name} onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="employee-position">Position</label><select id="employee-position" className="input" value={employeeForm.position} onChange={(event) => setEmployeeForm({ ...employeeForm, position: event.target.value })}>{["Rider", "Kitchen", "Support", "Manager", "Other"].map((position) => <option key={position}>{position}</option>)}</select></div>
            <div className="form-field"><label className="label" htmlFor="employee-phone">Phone</label><input id="employee-phone" className="input" required maxLength={40} value={employeeForm.phone} onChange={(event) => setEmployeeForm({ ...employeeForm, phone: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="employee-email">Email (optional)</label><input id="employee-email" className="input" type="email" value={employeeForm.email} onChange={(event) => setEmployeeForm({ ...employeeForm, email: event.target.value })} /></div>
            <div className="form-field"><label className="label" htmlFor="employee-notes">Notes (optional)</label><textarea id="employee-notes" className="input" rows={2} maxLength={500} value={employeeForm.notes} onChange={(event) => setEmployeeForm({ ...employeeForm, notes: event.target.value })} /></div>
            <button className="btn" disabled={busy}>{employeeForm.id ? "Save employee" : "Add employee"}</button>
            {employeeForm.id && <button className="btn-outline admin-cancel-edit" type="button" onClick={() => setEmployeeForm({ id: "", name: "", email: "", phone: "", position: "Rider", notes: "" })}>Cancel editing</button>}
          </form>
        </section>
      </div>}

      {activeTab === "restaurants" && <section className="panel admin-restaurant-panel"><h2>Restaurant availability</h2><p className="muted">Closed restaurants stay visible but cannot receive customer orders.</p>
        {restaurants.map((restaurant) => <div className="restaurant-toggle" key={restaurant._id}><div><b>{restaurant.name}</b><small>{restaurant.isOpen ? "Accepting orders" : "Not accepting orders"}</small></div><button className={`switch ${restaurant.isOpen ? "on" : ""}`} role="switch" aria-checked={restaurant.isOpen} aria-label={`Toggle ${restaurant.name} open`} onClick={() => void mutate("/api/admin", "PATCH", "Restaurant availability updated.", { restaurantId: restaurant._id, isOpen: !restaurant.isOpen })}><span /></button></div>)}
      </section>}

      <div className="admin-footer-links"><Link href="/">Browse restaurants →</Link><Link href="/orders">Order history →</Link><button className="signout-btn" onClick={() => void signOut()}>Sign out / switch account →</button></div>
    </main>
  );
}
