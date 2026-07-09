import { PrismaClient, UserRole, SettingType, IntegrationProvider, IntegrationStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // 1. Create Roles
  console.log("Creating roles...");
  const clientRole = await prisma.role.upsert({
    where: { name: "CLIENT" },
    update: {},
    create: {
      name: "CLIENT",
      description: "Regular customer who can browse, buy, and manage their account",
      permissions: {
        browse_products: true,
        add_to_cart: true,
        create_orders: true,
        view_own_orders: true,
        manage_own_account: true,
        write_reviews: true,
      },
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Business owner with full store management capabilities",
      permissions: {
        manage_products: true,
        manage_categories: true,
        manage_orders: true,
        manage_users: true,
        manage_settings: true,
        manage_integrations: true,
        view_analytics: true,
        manage_shipping: true,
        manage_taxes: true,
      },
    },
  });

  const developerRole = await prisma.role.upsert({
    where: { name: "DEVELOPER" },
    update: {},
    create: {
      name: "DEVELOPER",
      description: "System developer with full technical access and diagnostics",
      permissions: {
        all_admin_permissions: true,
        system_diagnostics: true,
        view_logs: true,
        manage_database: true,
        manage_system_config: true,
        api_access: true,
        view_all_data: true,
      },
    },
  });

  // 2. Create Admin User
  console.log("Creating admin user...");
  const bcrypt = require("bcryptjs");
  const adminPassword = await bcrypt.hash("Admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@shopnova.com" },
    update: {},
    create: {
      email: "admin@shopnova.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "ShopNova",
      roleId: adminRole.id,
      emailVerified: true,
      isActive: true,
    },
  });

  // 3. Create System Settings
  console.log("Creating system settings...");
  const settings = [
    // General
    { key: "store_name", value: "ShopNova", type: SettingType.TEXT, group: "general", label: "Store Name", isPublic: true },
    { key: "store_description", value: "Premium Commerce Engine", type: SettingType.TEXT, group: "general", label: "Store Description", isPublic: true },
    { key: "store_currency", value: "USD", type: SettingType.SELECT, group: "general", label: "Default Currency", isPublic: true },
    { key: "store_locale", value: "es", type: SettingType.TEXT, group: "general", label: "Default Locale", isPublic: true },

    // Pricing
    { key: "default_margin", value: "20", type: SettingType.NUMBER, group: "pricing", label: "Default Profit Margin (%)", description: "Applied to external product prices" },
    { key: "price_display_mode", value: "with_tax", type: SettingType.SELECT, group: "pricing", label: "Price Display Mode", description: "with_tax or without_tax" },

    // Tax
    { key: "default_tax_rate", value: "10", type: SettingType.NUMBER, group: "tax", label: "Default Tax Rate (%)" },
    { key: "tax_included_in_price", value: "false", type: SettingType.BOOLEAN, group: "tax", label: "Tax Included in Price" },

    // Shipping
    { key: "base_shipping_cost", value: "5.00", type: SettingType.NUMBER, group: "shipping", label: "Base Shipping Cost" },
    { key: "free_shipping_above", value: "100.00", type: SettingType.NUMBER, group: "shipping", label: "Free Shipping Above ($)" },

    // Payment
    { key: "stripe_enabled", value: "false", type: SettingType.BOOLEAN, group: "payment", label: "Stripe Enabled" },
    { key: "payment_methods", value: '["stripe","cash_on_delivery"]', type: SettingType.JSON, group: "payment", label: "Active Payment Methods" },

    // Appearance
    { key: "theme_mode", value: "dark", type: SettingType.SELECT, group: "appearance", label: "Theme Mode", isPublic: true },
    { key: "primary_color", value: "#6c5ce7", type: SettingType.TEXT, group: "appearance", label: "Primary Color", isPublic: true },
    { key: "accent_color", value: "#00cec9", type: SettingType.TEXT, group: "appearance", label: "Accent Color", isPublic: true },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  // 4. Create a default shipping method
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

  // 5. Create a default tax rule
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

  // 6. Create eBay integration placeholder
  console.log("Creating integrations...");
  await prisma.integration.upsert({
    where: { id: "ebay-integration" },
    update: {},
    create: {
      id: "ebay-integration",
      provider: IntegrationProvider.EBAY,
      name: "eBay Official API",
      status: IntegrationStatus.PENDING_SETUP,
      config: {
        sandbox: true,
        siteId: "EBAY-US",
      },
      credentials: {},
    },
  });

  console.log("Seed completed successfully!");
  console.log("Admin email: admin@shopnova.com");
  console.log("Admin password: Admin123!");
  console.log("IMPORTANT: Change the admin password after first login!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
