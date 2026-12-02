import { defineConfig } from "prisma/config";
import "dotenv/config";

const rawUrl = process.env.DATABASE_URL || "";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: rawUrl,
  },
});
