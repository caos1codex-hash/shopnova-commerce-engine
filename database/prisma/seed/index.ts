import { PrismaClient, UserRole, SettingType, IntegrationProvider, IntegrationStatus, LogType } from "@prisma/client";
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

// ============================================================
// PERMISSIONS DEFINITION
// ============================================================
const PERMISSIONS = [
  // Products
  { name: "products.view", description: "View products", module: "products" },
  { name: "products.create", description: "Create products", module: "products" },
  { name: "products.update", description: "Update products", module: "products" },
  { name: "products.delete", description: "Delete products", module: "products" },
  { name: "products.manage_images", description: "Manage product images", module: "products" },
  // Categories
  { name: "categories.view", description: "View categories", module: "categories" },
  { name: "categories.create", description: "Create categories", module: "categories" },
  { name: "categories.update", description: "Update categories", module: "categories" },
  { name: "categories.delete", description: "Delete categories", module: "categories" },
  // Orders
  { name: "orders.view_own", description: "View own orders", module: "orders" },
  { name: "orders.create", description: "Create orders", module: "orders" },
  { name: "orders.view_all", description: "View all orders", module: "orders" },
  { name: "orders.update_status", description: "Update order status", module: "orders" },
  { name: "orders.manage", description: "Full order management", module: "orders" },
  // Users
  { name: "users.view_own", description: "View own profile", module: "users" },
  { name: "users.update_own", description: "Update own profile", module: "users" },
  { name: "users.view_all", description: "View all users", module: "users" },
  { name: "users.manage", description: "Manage users", module: "users" },
  { name: "users.delete", description: "Delete users", module: "users" },
  // Cart
  { name: "cart.manage_own", description: "Manage own cart", module: "cart" },
  // Reviews
  { name: "reviews.write_own", description: "Write own reviews", module: "reviews" },
  { name: "reviews.manage_all", description: "Manage all reviews", module: "reviews" },
  // Settings
  { name: "settings.view", description: "View settings", module: "settings" },
  { name: "settings.update", description: "Update settings", module: "settings" },
  { name: "settings.manage", description: "Full settings management", module: "settings" },
  // Integrations
  { name: "integrations.view", description: "View integrations", module: "integrations" },
  { name: "integrations.manage", description: "Manage integrations", module: "integrations" },
  // eBay SDK (Sprint 2.1)
  { name: "integrations.ebay.browse", description: "eBay Browse API access", module: "integrations" },
  { name: "integrations.ebay.inventory", description: "eBay Inventory API access", module: "integrations" },
  { name: "integrations.ebay.orders", description: "eBay Fulfillment API access", module: "integrations" },
  { name: "integrations.ebay.analytics", description: "eBay Analytics API access", module: "integrations" },
  // Analytics
  { name: "analytics.view", description: "View analytics", module: "analytics" },
  // Roles & Permissions
  { name: "roles.view", description: "View roles", module: "rbac" },
  { name: "roles.manage", description: "Manage roles", module: "rbac" },
  { name: "permissions.view", description: "View permissions", module: "rbac" },
  { name: "permissions.manage", description: "Manage permissions", module: "rbac" },
  // Audit
  { name: "audit.view", description: "View audit logs", module: "audit" },
  { name: "audit.export", description: "Export audit logs", module: "audit" },
  // System (Developer only)
  { name: "system.dashboard", description: "Access system dashboard", module: "system" },
  { name: "system.logs", description: "View system logs", module: "system" },
  { name: "system.logs_clear", description: "Clear system logs", module: "system" },
  { name: "system.config", description: "System configuration", module: "system" },
  { name: "system.maintenance", description: "Maintenance mode", module: "system" },
  { name: "system.backup", description: "Database backup", module: "system" },
  { name: "system.cache", description: "Cache management", module: "system" },
  { name: "system.diagnostics", description: "System diagnostics", module: "system" },
  // Product Import (Sprint 2.2)
  { name: "import.view", description: "View import jobs and history", module: "import" },
  { name: "import.create", description: "Create and run import jobs", module: "import" },
  { name: "import.manage", description: "Manage imports, mappings, and queue", module: "import" },
];

// ============================================================
// ROLE-PERMISSION MAPPING
// ============================================================
const ROLE_PERMISSIONS: Record<string, string[]> = {
  CLIENT: [
    "products.view", "categories.view",
    "orders.view_own", "orders.create",
    "users.view_own", "users.update_own",
    "cart.manage_own", "reviews.write_own",
  ],
  ADMIN: [
    "products.view", "products.create", "products.update", "products.delete", "products.manage_images",
    "categories.view", "categories.create", "categories.update", "categories.delete",
    "orders.view_own", "orders.create", "orders.view_all", "orders.update_status", "orders.manage",
    "users.view_own", "users.update_own", "users.view_all", "users.manage",
    "cart.manage_own", "reviews.manage_all",
    "settings.view", "settings.update",
    "integrations.view", "integrations.manage",
    "analytics.view",
    "audit.view",
    "import.view", "import.create", "import.manage",
  ],
  DEVELOPER: [
    "products.view", "products.create", "products.update", "products.delete", "products.manage_images",
    "categories.view", "categories.create", "categories.update", "categories.delete",
    "orders.view_own", "orders.create", "orders.view_all", "orders.update_status", "orders.manage",
    "users.view_own", "users.update_own", "users.view_all", "users.manage", "users.delete",
    "cart.manage_own", "reviews.manage_all",
    "settings.view", "settings.update", "settings.manage",
    "integrations.view", "integrations.manage",
    "integrations.ebay.browse", "integrations.ebay.inventory", "integrations.ebay.orders", "integrations.ebay.analytics",
    "analytics.view",
    "roles.view", "roles.manage", "permissions.view", "permissions.manage",
    "audit.view", "audit.export",
    "system.dashboard", "system.logs", "system.logs_clear", "system.config",
    "system.maintenance", "system.backup", "system.cache", "system.diagnostics",
    "import.view", "import.create", "import.manage",
  ],
};

// ============================================================
// SETTINGS DEFINITION
// ============================================================
const SETTINGS: Array<{
  key: string; value: string; type: SettingType; group: string;
  label: string; description?: string; isPublic?: boolean; metadata?: any;
}> = [
  // GENERAL
  { key: "store_name", value: "ShopNova", type: SettingType.TEXT, group: "general", label: "Nombre de la tienda", description: "Nombre visible en la tienda", isPublic: true },
  { key: "store_description", value: "Premium Commerce Engine", type: SettingType.TEXT, group: "general", label: "Descripcion de la tienda", isPublic: true },
  { key: "store_logo", value: "", type: SettingType.TEXT, group: "general", label: "Logo URL", isPublic: true },
  { key: "store_locale", value: "es", type: SettingType.TEXT, group: "general", label: "Idioma por defecto", description: "Codigo de idioma ISO 639-1", isPublic: true },
  { key: "store_timezone", value: "America/Asuncion", type: SettingType.TEXT, group: "general", label: "Zona horaria", description: "IANA timezone identifier", isPublic: true },

  // COMMERCE
  { key: "store_currency", value: "USD", type: SettingType.SELECT, group: "commerce", label: "Moneda por defecto", isPublic: true, metadata: { options: ["USD", "EUR", "PYG", "ARS", "BRL"] } },
  { key: "default_margin", value: "20", type: SettingType.NUMBER, group: "commerce", label: "Margen de ganancia por defecto (%)", description: "Aplicado a precios de productos externos" },
  { key: "price_display_mode", value: "with_tax", type: SettingType.SELECT, group: "commerce", label: "Modo de mostrar precio", description: "Incluir impuesto o no", metadata: { options: ["with_tax", "without_tax"] } },

  // TAX
  { key: "default_tax_rate", value: "10", type: SettingType.NUMBER, group: "tax", label: "Tasa de impuesto por defecto (%)" },
  { key: "tax_included_in_price", value: "false", type: SettingType.BOOLEAN, group: "tax", label: "Impuesto incluido en precio" },
  { key: "tax_enabled", value: "true", type: SettingType.BOOLEAN, group: "tax", label: "Sistema de impuestos activo" },

  // SHIPPING
  { key: "base_shipping_cost", value: "5.00", type: SettingType.NUMBER, group: "shipping", label: "Costo base de envio" },
  { key: "free_shipping_above", value: "100.00", type: SettingType.NUMBER, group: "shipping", label: "Envio gratis arriba de ($)" },
  { key: "shipping_enabled", value: "true", type: SettingType.BOOLEAN, group: "shipping", label: "Sistema de envios activo" },

  // PAYMENTS
  { key: "stripe_enabled", value: "false", type: SettingType.BOOLEAN, group: "payment", label: "Stripe habilitado" },
  { key: "payment_methods", value: '["stripe","cash_on_delivery"]', type: SettingType.JSON, group: "payment", label: "Metodos de pago activos", metadata: { options: ["stripe", "paypal", "cash_on_delivery", "bank_transfer"] } },
  { key: "stripe_public_key", value: "", type: SettingType.TEXT, group: "payment", label: "Stripe Public Key" },
  { key: "stripe_secret_key", value: "", type: SettingType.TEXT, group: "payment", label: "Stripe Secret Key" },

  // INTEGRATIONS
  { key: "ebay_sandbox_mode", value: "true", type: SettingType.BOOLEAN, group: "integrations", label: "eBay Modo Sandbox" },
  { key: "google_oauth_enabled", value: "false", type: SettingType.BOOLEAN, group: "integrations", label: "Google OAuth habilitado" },
  // IMPORT ENGINE (Sprint 2.2)
  { key: "import_batch_size", value: "50", type: SettingType.NUMBER, group: "integrations", label: "Tamaño de lote de importación" },
  { key: "import_max_retries", value: "3", type: SettingType.NUMBER, group: "integrations", label: "Reintentos máximos por item" },
  { key: "import_default_margin", value: "20", type: SettingType.NUMBER, group: "integrations", label: "Margen de importación por defecto (%)" },
  { key: "import_download_images", value: "false", type: SettingType.BOOLEAN, group: "integrations", label: "Descargar imágenes durante importación" },
  { key: "import_detect_duplicates", value: "true", type: SettingType.BOOLEAN, group: "integrations", label: "Detectar productos duplicados" },

  // APPEARANCE
  { key: "theme_mode", value: "dark", type: SettingType.SELECT, group: "appearance", label: "Modo de tema", isPublic: true, metadata: { options: ["dark", "light", "auto"] } },
  { key: "primary_color", value: "#6c5ce7", type: SettingType.TEXT, group: "appearance", label: "Color primario", isPublic: true },
  { key: "accent_color", value: "#00cec9", type: SettingType.TEXT, group: "appearance", label: "Color de acento", isPublic: true },
  { key: "reduced_motion", value: "false", type: SettingType.BOOLEAN, group: "appearance", label: "Reducir animaciones", description: "Respetar prefers-reduced-motion" },

  // SYSTEM
  { key: "maintenance_mode", value: "false", type: SettingType.BOOLEAN, group: "system", label: "Modo mantenimiento" },
  { key: "cache_enabled", value: "true", type: SettingType.BOOLEAN, group: "system", label: "Cache habilitado" },
  { key: "log_retention_days", value: "30", type: SettingType.NUMBER, group: "system", label: "Retencion de logs (dias)" },
  { key: "max_login_attempts", value: "5", type: SettingType.NUMBER, group: "system", label: "Intentos maximos de login" },
];

async function main() {
  console.log("Seeding database (Sprint 1.2)...");

  // 1. Create Permissions
  console.log("Creating permissions...");
  const permissionMap: Record<string, string> = {};
  for (const perm of PERMISSIONS) {
    const created = await prisma.permission.upsert({
      where: { name: perm.name },
      update: { description: perm.description, module: perm.module },
      create: perm,
    });
    permissionMap[perm.name] = created.id;
  }
  console.log(`  Created ${PERMISSIONS.length} permissions`);

  // 2. Create Roles
  console.log("Creating roles...");
  const roleDescriptions: Record<string, string> = {
    CLIENT: "Cliente comprador con acceso basico a la tienda",
    ADMIN: "Administrador del negocio con gestion completa de la tienda",
    DEVELOPER: "Administrador tecnico con acceso total al sistema y diagnostico",
  };

  const roleMap: Record<string, string> = {};
  for (const [roleName, desc] of Object.entries(roleDescriptions)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: desc, isSystem: true },
      create: { name: roleName, description: desc, isSystem: true },
    });
    roleMap[roleName] = role.id;
  }

  // 3. Assign Permissions to Roles
  console.log("Assigning permissions to roles...");
  for (const [roleName, permNames] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleMap[roleName];
    if (!roleId) continue;

    for (const permName of permNames) {
      const permId = permissionMap[permName];
      if (!permId) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId, permissionId: permId },
        },
        update: {},
        create: { roleId, permissionId: permId },
      });
    }
    console.log(`  ${roleName}: ${permNames.length} permissions`);
  }

  // 4. Create Admin User
  console.log("Creating admin user...");
  const adminPassword = await bcrypt.hash("Admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@shopnova.com" },
    update: {},
    create: {
      email: "admin@shopnova.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "ShopNova",
      roleId: roleMap["ADMIN"],
      emailVerified: true,
      isActive: true,
    },
  });

  // 5. Create Developer User
  console.log("Creating developer user...");
  const devPassword = await bcrypt.hash("Dev123!", 12);
  await prisma.user.upsert({
    where: { email: "dev@shopnova.com" },
    update: {},
    create: {
      email: "dev@shopnova.com",
      passwordHash: devPassword,
      firstName: "Developer",
      lastName: "ShopNova",
      roleId: roleMap["DEVELOPER"],
      emailVerified: true,
      isActive: true,
    },
  });

  // 6. Create System Settings
  console.log("Creating system settings...");
  for (const setting of SETTINGS) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log(`  Created ${SETTINGS.length} settings across ${new Set(SETTINGS.map(s => s.group)).size} groups`);

  // 7. Create default shipping method
  console.log("Creating shipping methods...");
  await prisma.shippingMethod.upsert({
    where: { id: "default-standard" },
    update: {},
    create: {
      id: "default-standard",
      name: "Standard Shipping",
      description: "Delivery in 5-7 business days",
      baseCost: 5.00,
      freeAbove: 100.00,
      isActive: true,
      sortOrder: 1,
    },
  });

  // 8. Create default tax rule
  console.log("Creating tax rules...");
  await prisma.taxRule.upsert({
    where: { id: "default-tax" },
    update: {},
    create: {
      id: "default-tax",
      name: "Default Tax",
      rate: 10.00,
      isActive: true,
      priority: 1,
    },
  });

  // 9. Create eBay integration placeholder
  console.log("Creating integrations...");
  await prisma.integration.upsert({
    where: { id: "ebay-integration" },
    update: {},
    create: {
      id: "ebay-integration",
      provider: IntegrationProvider.EBAY,
      name: "eBay Official API",
      status: IntegrationStatus.PENDING_SETUP,
      config: { sandbox: true, siteId: "EBAY-US" },
      credentials: {},
    },
  });

  // 10. Create initial audit log entry
  console.log("Creating initial audit entry...");
  await prisma.auditLog.create({
    data: {
      action: "SYSTEM_INIT",
      entity: "System",
      details: { message: "System initialized with seed data", version: "1.2" },
    },
  });

  // 11. Create initial system log entries
  console.log("Creating initial system logs...");
  await prisma.systemLog.createMany({
    data: [
      { level: LogType.INFO, message: "Database seed completed successfully", module: "system" },
      { level: LogType.INFO, message: "RBAC system initialized with 3 roles and " + PERMISSIONS.length + " permissions", module: "rbac" },
      { level: LogType.SECURITY, message: "Default admin user created - password should be changed", module: "auth" },
    ],
  });

  console.log("\nSeed completed successfully!");
  console.log("========================================");
  console.log("Admin:    admin@shopnova.com / Admin123!");
  console.log("Developer: dev@shopnova.com / Dev123!");
  console.log("========================================");
  console.log("IMPORTANT: Change default passwords after first login!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });