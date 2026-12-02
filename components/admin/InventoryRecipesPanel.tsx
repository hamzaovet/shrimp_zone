"use client";

import React, { useEffect, useState } from "react";
import { Package, AlertTriangle, Plus, Save, Flame, ArrowDownUp } from "lucide-react";

interface InventoryRecipesProps {
  branchId: string;
  branches: any[];
  staffUser: any;
}

export default function InventoryRecipesPanel({ branchId, branches, staffUser }: InventoryRecipesProps) {
  const activeBranchId = branchId === "ALL" ? branches[0]?.id || "" : branchId;

  const [stocks, setStocks] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [rawMaterials, setRawMaterials] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);

  // Restock Form
  const [restockForm, setRestockForm] = useState({
    rawMaterialId: "",
    action: "RESTOCK",
    quantity: "",
    unitCost: "",
    supplierName: "",
    invoiceNumber: "",
    recordExpense: true,
  });

  // New Raw Material
  const [newMat, setNewMat] = useState({ nameAr: "", unit: "KG", costPerUnit: "", minStockAlert: "15" });

  // Recipe Editor
  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [recipeRows, setRecipeRows] = useState<Array<{ rawMaterialId: string; qtyRequired: string }>>([]);

  const loadData = async () => {
    const [invRes, menuRes] = await Promise.all([
      fetch(`/api/inventory?branchId=${branchId}`),
      fetch("/api/menu"),
    ]);
    const [invData, menuData] = await Promise.all([invRes.json(), menuRes.json()]);
    if (invData.success) {
      setStocks(invData.stocks || []);
      setAlerts(invData.lowStockAlerts || []);
      setMovements(invData.movements || []);
      setRawMaterials(invData.rawMaterials || []);
      if (!restockForm.rawMaterialId && invData.rawMaterials?.[0]) {
        setRestockForm((p) => ({ ...p, rawMaterialId: invData.rawMaterials[0].id }));
      }
    }
    if (menuData.success) {
      setMenuItems(menuData.items || []);
      if (!selectedMenuId && menuData.items?.[0]) {
        setSelectedMenuId(menuData.items[0].id);
        setRecipeRows(
          (menuData.items[0].recipes || []).map((r: any) => ({
            rawMaterialId: r.rawMaterialId,
            qtyRequired: String(r.qtyRequired),
          }))
        );
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [branchId]);

  const handleSelectMenu = (mId: string) => {
    setSelectedMenuId(mId);
    const m = menuItems.find((x) => x.id === mId);
    setRecipeRows(
      (m?.recipes || []).map((r: any) => ({
        rawMaterialId: r.rawMaterialId,
        qtyRequired: String(r.qtyRequired),
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Low Stock Alerts Banner */}
      {alerts.length > 0 && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-5 space-y-2">
          <div className="text-sm font-black text-rose-900 flex items-center gap-2">
            <AlertTriangle size={18} className="text-rose-600" />
            <span>تنبيهات نواقص المخزن الفورية ({alerts.length} صنف تحت الحد الأدنى)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a) => (
              <span key={a.id} className="px-3 py-1 rounded-xl bg-white border border-rose-200 text-xs font-black text-rose-800">
                {a.branch?.nameAr}: {a.rawMaterial?.nameAr} ({a.currentStock.toFixed(2)} {a.rawMaterial?.unit} / حد {a.minStockAlert})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Branch Stocks + Restock & New Material */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeBranchId) return alert("اختر فرعاً محدداً");
              const res = await fetch("/api/inventory", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...restockForm,
                  branchId: activeBranchId,
                  recordedBy: staffUser.name,
                }),
              });
              const d = await res.json();
              if (d.success) {
                setRestockForm({ ...restockForm, quantity: "", invoiceNumber: "" });
                loadData();
                alert("✅ تم تحديث رصيد مخزن الفرع وتسجيل الحركة");
              }
            }}
            className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-black flex items-center gap-2 text-slate-900">
              <Package size={16} className="text-orange-600" />
              <span>توريد / تسوية مخزن ({branches.find((b) => b.id === activeBranchId)?.nameAr})</span>
            </h3>
            <select
              value={restockForm.action}
              onChange={(e) => setRestockForm({ ...restockForm, action: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            >
              <option value="RESTOCK">توريد وإضافة للمخزن (INBOUND)</option>
              <option value="WASTE">هالك / فاقد تشغيل (WASTE)</option>
              <option value="ADJUSTMENT">تسوية جردية</option>
            </select>
            <select
              value={restockForm.rawMaterialId}
              onChange={(e) => setRestockForm({ ...restockForm, rawMaterialId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            >
              {rawMaterials.map((rm) => (
                <option key={rm.id} value={rm.id}>{rm.nameAr} ({rm.unit})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                step="0.01"
                placeholder="الكمية *"
                value={restockForm.quantity}
                onChange={(e) => setRestockForm({ ...restockForm, quantity: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              />
              <input
                type="number"
                step="0.01"
                placeholder="سعر الوحدة (اختياري)"
                value={restockForm.unitCost}
                onChange={(e) => setRestockForm({ ...restockForm, unitCost: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="اسم المورد"
                value={restockForm.supplierName}
                onChange={(e) => setRestockForm({ ...restockForm, supplierName: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
              <input
                placeholder="رقم الفاتورة"
                value={restockForm.invoiceNumber}
                onChange={(e) => setRestockForm({ ...restockForm, invoiceNumber: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={restockForm.recordExpense}
                onChange={(e) => setRestockForm({ ...restockForm, recordExpense: e.target.checked })}
              />
              <span>تسجيل قيمة التوريد كمصروف للفرع تلقائياً</span>
            </label>
            <button type="submit" className="w-full py-3 rounded-xl bg-orange-600 text-white font-black cursor-pointer">
              تنفيذ وتحديث المخزن
            </button>
          </form>

          {/* Add New Raw Material */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch("/api/inventory", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "CREATE_MATERIAL", ...newMat }),
              });
              const d = await r.json();
              if (d.success) {
                setNewMat({ nameAr: "", unit: "KG", costPerUnit: "", minStockAlert: "15" });
                loadData();
              }
            }}
            className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5 text-xs"
          >
            <h3 className="text-sm font-black">تعريف خامة جديدة على كل الفروع</h3>
            <input required placeholder="اسم الخامة (مثلاً: كابوريا نتي طازجة)" value={newMat.nameAr} onChange={(e) => setNewMat({ ...newMat, nameAr: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
            <div className="grid grid-cols-3 gap-2">
              <select value={newMat.unit} onChange={(e) => setNewMat({ ...newMat, unit: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold">
                <option value="KG">كجم</option>
                <option value="LITER">لتر</option>
                <option value="PIECE">قطعة</option>
              </select>
              <input required type="number" placeholder="التكلفة" value={newMat.costPerUnit} onChange={(e) => setNewMat({ ...newMat, costPerUnit: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              <input type="number" placeholder="حد تنبيه" value={newMat.minStockAlert} onChange={(e) => setNewMat({ ...newMat, minStockAlert: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-300" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-black cursor-pointer">إضافة للنظام</button>
          </form>
        </div>

        {/* Right: Current Stocks Table + Real-Time Movements */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900">أرصدة مخازن الفروع اللحظية</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto">
              {stocks.map((s) => {
                const isLow = s.currentStock <= s.minStockAlert;
                return (
                  <div
                    key={s.id}
                    className={`p-3 rounded-2xl border text-xs ${
                      isLow ? "bg-rose-50 border-rose-300" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="text-[10px] font-bold text-slate-500">{s.branch?.nameAr}</div>
                    <div className="font-black text-slate-900 mt-0.5">{s.rawMaterial?.nameAr}</div>
                    <div className={`text-sm font-black mt-1 ${isLow ? "text-rose-700" : "text-emerald-700"}`}>
                      {s.currentStock.toFixed(2)} {s.rawMaterial?.unit}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recipe BOM Linker */}
          <div className="bg-white border-2 border-sky-200 rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Flame size={16} className="text-orange-600" />
                  <span>إدارة الريسبي الموحدة (الخصم اللحظي من المخازن عند البيع)</span>
                </h3>
                <p className="text-[11px] text-slate-500">حدد مقادير الخامات لكل طبق؛ أي بيع في أي فرع يخصمها فوراً من مخزن ذلك الفرع</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const r = await fetch("/api/menu", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      id: selectedMenuId,
                      recipes: recipeRows.filter((x) => x.rawMaterialId && Number(x.qtyRequired) > 0),
                    }),
                  });
                  const d = await r.json();
                  if (d.success) {
                    alert("✅ تم تحديث الريسبي بنجاح على مستوى كل الفروع");
                    loadData();
                  }
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <Save size={13} /> حفظ الريسبي
              </button>
            </div>

            <select
              value={selectedMenuId}
              onChange={(e) => handleSelectMenu(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-black"
            >
              {menuItems.map((m) => (
                <option key={m.id} value={m.id}>{m.nameAr} ({m.price} ج.م)</option>
              ))}
            </select>

            <div className="space-y-2 text-xs">
              {recipeRows.map((row, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select
                    value={row.rawMaterialId}
                    onChange={(e) => {
                      const next = [...recipeRows];
                      next[idx].rawMaterialId = e.target.value;
                      setRecipeRows(next);
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  >
                    {rawMaterials.map((rm) => (
                      <option key={rm.id} value={rm.id}>{rm.nameAr} ({rm.unit})</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="الكمية"
                    value={row.qtyRequired}
                    onChange={(e) => {
                      const next = [...recipeRows];
                      next[idx].qtyRequired = e.target.value;
                      setRecipeRows(next);
                    }}
                    className="w-28 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setRecipeRows(recipeRows.filter((_, i) => i !== idx))}
                    className="px-2.5 py-2 rounded-xl bg-rose-50 text-rose-600 font-black cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  rawMaterials[0] && setRecipeRows([...recipeRows, { rawMaterialId: rawMaterials[0].id, qtyRequired: "0.25" }])
                }
                className="text-xs font-black text-sky-700 flex items-center gap-1 cursor-pointer pt-1"
              >
                <Plus size={14} /> إضافة مكون للريسبي
              </button>
            </div>
          </div>

          {/* Latest Movements Log */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <ArrowDownUp size={15} className="text-orange-600" />
              <span>سجل حركات المخازن والخصم اللحظي ({movements.length})</span>
            </h3>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {movements.map((mv) => (
                <div key={mv.id} className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="font-black text-slate-900">{mv.rawMaterial?.nameAr}</span>
                    <span className="text-slate-500 mr-2">({mv.branch?.nameAr} • {mv.notes || mv.type})</span>
                  </div>
                  <span className={`font-black ${mv.quantity >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                    {mv.quantity >= 0 ? "+" : ""}{mv.quantity} {mv.rawMaterial?.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
