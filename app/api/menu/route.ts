import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const showAll = req.nextUrl.searchParams.get("all") === "1";
    const items = await prisma.menuItem.findMany({
      where: showAll ? {} : { isAvailable: true },
      include: {
        recipes: {
          include: {
            rawMaterial: { select: { id: true, nameAr: true, unit: true, costPerUnit: true } },
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ success: true, items });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { nameAr, nameEn, category, price, costPrice, description, imageUrl, prepStation, isPopular, recipes } =
      await req.json();

    if (!nameAr || price === undefined) {
      return NextResponse.json({ success: false, error: "اسم الصنف والسعر الموحد مطلوبان" }, { status: 400 });
    }

    const count = await prisma.menuItem.count();
    const code = `SZ-${101 + count}`;

    const item = await prisma.menuItem.create({
      data: {
        code,
        nameAr: nameAr.trim(),
        nameEn: nameEn?.trim() || null,
        category: category || "MEALS",
        price: parseFloat(price),
        costPrice: costPrice ? parseFloat(costPrice) : 0,
        description: description || null,
        imageUrl: imageUrl || "/images/menu/bucket.jpg",
        prepStation: prepStation || "KITCHEN",
        isPopular: Boolean(isPopular),
        isAvailable: true,
        ...(Array.isArray(recipes) &&
          recipes.length > 0 && {
            recipes: {
              create: recipes.map((r: any) => ({
                rawMaterialId: r.rawMaterialId,
                qtyRequired: parseFloat(r.qtyRequired),
              })),
            },
          }),
      },
      include: { recipes: { include: { rawMaterial: true } } },
    });

    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, price, isAvailable, recipes, nameAr } = body;
    if (!id) return NextResponse.json({ success: false, error: "معرف الصنف مطلوب" }, { status: 400 });

    if (Array.isArray(recipes)) {
      await prisma.recipeItem.deleteMany({ where: { menuItemId: id } });
      if (recipes.length > 0) {
        await prisma.recipeItem.createMany({
          data: recipes.map((r: any) => ({
            menuItemId: id,
            rawMaterialId: r.rawMaterialId,
            qtyRequired: parseFloat(r.qtyRequired),
          })),
        });
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        ...(nameAr && { nameAr: nameAr.trim() }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(isAvailable !== undefined && { isAvailable: Boolean(isAvailable) }),
      },
      include: { recipes: { include: { rawMaterial: true } } },
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
