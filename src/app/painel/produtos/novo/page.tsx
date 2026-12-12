import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/panel/ProductForm";
export default async function NewProduct() {
  const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true } });
  return <ProductForm categories={categories} />;
}
