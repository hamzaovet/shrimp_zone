export interface MenuCategoryInfo {
  key: string;
  label: string;
  shortLabel: string;
}

export const MENU_CATEGORIES: MenuCategoryInfo[] = [
  { key: "ALL", label: "كل الأصناف", shortLabel: "الكل" },
  { key: "MEALS", label: "🍱 وجبات", shortLabel: "وجبات" },
  { key: "MINI_TRAYS", label: "🍤 ميني صواني", shortLabel: "ميني صواني" },
  { key: "TRAYS", label: "🦞 عرض الصواني", shortLabel: "عرض الصواني" },
  { key: "TAGINES", label: "🍲 الطواجن", shortLabel: "الطواجن" },
  { key: "SOUPS", label: "🥣 الشوربة والملوخية", shortLabel: "الشوربة والملوخية" },
  { key: "PASTA", label: "🍝 الباستا", shortLabel: "الباستا" },
  { key: "RICE", label: "🍚 الأرز", shortLabel: "الأرز" },
  { key: "SANDWICHES", label: "🥖 الساندوتشات", shortLabel: "الساندوتشات" },
  { key: "SALADS_SAUCES", label: "🥗 السلطات والصوصات", shortLabel: "سلطات وصوصات" },
  { key: "APPETIZERS", label: "🍟 مقبلات", shortLabel: "مقبلات" },
  { key: "DRINKS", label: "🥤 مشروبات", shortLabel: "مشروبات" },
];

export const CATEGORY_LABEL_MAP: Record<string, string> = Object.fromEntries(
  MENU_CATEGORIES.map((c) => [c.key, c.label])
);
