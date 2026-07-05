import { ChevronDown, ChevronRight, Download, Plus, Save, ToggleLeft, ToggleRight, Trash2, Upload } from "lucide-react";
import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { downloadText, noteExportRows, noteGroupExportRows, parseCsv, productExportRows, toCsv } from "../lib/catalogCsv";
import { orderTypeLabel, roleLabel } from "../lib/labels";
import { formatMoney } from "../lib/money";
import { canManageHeadquarters } from "../lib/permissions";
import { isHeadquartersData, useStore } from "../lib/store";
import type { Branch, Category, IntegrationSetting, OrderType, PaymentOption, Product, ProductNoteGroup, ProductNoteOption, Role, User } from "../lib/types";

async function readCsvRows(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return [];
  return parseCsv(await file.text());
}

async function readImageDataUrl(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return "";
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const integrationLabels: Record<IntegrationSetting["platform"], string> = {
  MC_PRINT3: "MC-Print3",
  FOODPANDA: "foodpanda",
  UBEREATS: "Uber Eats",
  LINE_PAY: "LINE Pay",
  JKO_PAY: "街口支付",
};

const integrationPlatforms: IntegrationSetting["platform"][] = ["MC_PRINT3", "FOODPANDA", "UBEREATS", "LINE_PAY", "JKO_PAY"];
const deliveryPlatforms: IntegrationSetting["platform"][] = ["FOODPANDA", "UBEREATS"];
const mobilePayPlatforms: IntegrationSetting["platform"][] = ["LINE_PAY", "JKO_PAY"];

function integrationDefault(platform: IntegrationSetting["platform"], data: { integrations?: IntegrationSetting[] }): IntegrationSetting {
  return data.integrations?.find((integration) => integration.platform === platform) || {
    platform,
    enabled: false,
    menuSyncEnabled: false,
    orderSyncEnabled: false,
  };
}

export function ProductsAdminPage() {
  const { data, deleteProduct, importProductsFromRows, toggleProduct, upsertProduct } = useStore();
  const categories = data.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const products = data.products.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const productsByCategory = categories.map((category) => ({
    category,
    products: products.filter((product) => product.categoryId === category.id),
  }));
  const [editing, setEditing] = useState<Product | null>(null);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [imageUrl, setImageUrl] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => new Set(categories.map((category) => category.id)));
  const productImportRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  function startEditing(product: Product | null) {
    setEditing(product);
    setCategoryId(product?.categoryId || categories[0]?.id || "");
    setImageUrl(product?.imageUrl || "");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertProduct({
      id: editing?.id,
      categoryId: String(form.get("categoryId") || categoryId),
      nameZh: String(form.get("nameZh") || ""),
      nameVi: String(form.get("nameVi") || ""),
      nameEn: String(form.get("nameEn") || ""),
      nameJa: String(form.get("nameJa") || ""),
      nameKo: String(form.get("nameKo") || ""),
      nameTh: String(form.get("nameTh") || ""),
      nameMs: String(form.get("nameMs") || ""),
      mnemonicCode: String(form.get("mnemonicCode") || ""),
      description: String(form.get("description") || ""),
      price: Number(form.get("price") || 0),
      imageUrl,
      sortOrder: Number(form.get("sortOrder") || 0),
      isActive: form.get("isActive") === "on",
    });
    startEditing(null);
    event.currentTarget.reset();
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const dataUrl = await readImageDataUrl(event);
    if (dataUrl) setImageUrl(dataUrl);
  }

  async function importProducts(event: ChangeEvent<HTMLInputElement>) {
    const rows = await readCsvRows(event);
    if (rows.length > 0) importProductsFromRows(rows);
  }

  function removeProduct(product: Product) {
    if (!window.confirm(`確認刪除 ${product.nameZh}？`)) return;
    deleteProduct(product.id);
    if (editing?.id === product.id) startEditing(null);
  }

  function toggleCategory(category: Category) {
    setExpandedCategories((current) => {
      const next = new Set(current);
      next.has(category.id) ? next.delete(category.id) : next.add(category.id);
      return next;
    });
  }

  return (
    <section>
      <PageHeader title="商品管理" eyebrow="Products">
        <button className="secondary-button" onClick={() => downloadText("vietorder-products.csv", toCsv(productExportRows(data)))}>
          <Download size={17} />匯出
        </button>
        <button className="secondary-button" onClick={() => productImportRef.current?.click()}>
          <Upload size={17} />匯入
        </button>
        <input ref={productImportRef} type="file" accept=".csv,text/csv" hidden onChange={importProducts} />
        <button className="secondary-button" onClick={() => startEditing(null)}>
          <Plus size={17} />新增
        </button>
      </PageHeader>
      <div className="admin-grid product-admin-layout">
        <form className="panel form-grid product-editor-panel" key={editing?.id || "new-product"} onSubmit={submit}>
          <h2>{editing ? "編輯商品" : "新增商品"}</h2>
          <label>分類<select name="categoryId" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>{categories.map((category) => <option key={category.id} value={category.id}>{category.nameZh}</option>)}</select></label>
          <label>中文名稱<input name="nameZh" required defaultValue={editing?.nameZh || ""} /></label>
          <label>越文名稱<input name="nameVi" defaultValue={editing?.nameVi || ""} /></label>
          <label>英文名稱<input name="nameEn" defaultValue={editing?.nameEn || ""} /></label>
          <label>日文名稱<input name="nameJa" defaultValue={editing?.nameJa || ""} /></label>
          <label>韓文名稱<input name="nameKo" defaultValue={editing?.nameKo || ""} /></label>
          <label>泰文名稱<input name="nameTh" defaultValue={editing?.nameTh || ""} /></label>
          <label>馬來文名稱<input name="nameMs" defaultValue={editing?.nameMs || ""} /></label>
          <label>助記碼<input name="mnemonicCode" placeholder="例如 PHO" defaultValue={editing?.mnemonicCode || ""} /></label>
          <label>售價<input name="price" required type="number" min={0} defaultValue={editing?.price || 0} /></label>
          <label>排序<input name="sortOrder" type="number" min={0} defaultValue={editing?.sortOrder || 0} /></label>
          <label>圖片 URL<input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." /></label>
          <div className="button-row">
            <button className="secondary-button" type="button" onClick={() => imageInputRef.current?.click()}><Upload size={17} />上傳圖片</button>
            {imageUrl && <button className="ghost-button" type="button" onClick={() => setImageUrl("")}>清除圖片</button>}
          </div>
          <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={uploadImage} />
          {imageUrl && <img className="image-preview" src={imageUrl} alt="商品圖片預覽" />}
          <label>描述<textarea name="description" defaultValue={editing?.description || ""} /></label>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={editing?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存商品</button>
        </form>
        <div className="panel product-list-panel">
          <h2>商品列表</h2>
          <div className="grouped-admin-list">
            {productsByCategory.map(({ category, products: categoryProducts }) => (
              <section className="admin-list-group" key={category.id}>
                <button className="group-toggle" type="button" onClick={() => toggleCategory(category)}>
                  {expandedCategories.has(category.id) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  <strong>{category.nameZh}</strong>
                  <span>{categoryProducts.length} 品項</span>
                </button>
                {expandedCategories.has(category.id) && (
                  <div className="admin-list">
                    {categoryProducts.map((product) => (
                      <div className="admin-list-row product-admin-row" key={product.id}>
                        {product.imageUrl ? <img className="product-admin-thumb" src={product.imageUrl} alt={product.nameZh} /> : <div className="product-admin-thumb placeholder">{product.nameZh.slice(0, 1)}</div>}
                        <button className="row-main" type="button" onClick={() => startEditing(product)}>
                          <span>{product.nameZh}<em>{product.nameVi || product.nameEn || "尚未設定其他語系名稱"}</em></span>
                          <strong>{formatMoney(product.price)}</strong>
                        </button>
                        <button className="icon-button" title="啟用切換" onClick={() => toggleProduct(product.id)}>{product.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}</button>
                        <button className="icon-button danger-icon" title="刪除商品" onClick={() => removeProduct(product)}><Trash2 size={18} /></button>
                      </div>
                    ))}
                  </div>
                )}
                {expandedCategories.has(category.id) && categoryProducts.length === 0 && <p className="empty-state">此分類尚無品項</p>}
              </section>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductNotesAdminPage() {
  const { data, deleteProductNoteGroup, deleteProductNoteOption, importNoteGroupsFromRows, importNotesFromRows, toggleProductNoteGroup, toggleProductNoteOption, upsertProductNoteGroup, upsertProductNoteOption } = useStore();
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set(data.productNoteGroups.map((group) => group.id)));
  const noteImportRef = useRef<HTMLInputElement>(null);
  const groupImportRef = useRef<HTMLInputElement>(null);
  const products = data.products.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const productGroupsByCategory = data.categories
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => ({
      category,
      products: products.filter((product) => product.categoryId === category.id),
    }))
    .filter((group) => group.products.length > 0);
  const notes = (data.productNoteOptions || []).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const groups = (data.productNoteGroups || []).slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const editingNote = notes.find((note) => note.id === editingNoteId) || null;
  const editingGroup = groups.find((group) => group.id === editingGroupId) || null;

  function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertProductNoteOption({
      id: editingNote?.id,
      label: String(form.get("label") || ""),
      labelVi: String(form.get("labelVi") || ""),
      labelEn: String(form.get("labelEn") || ""),
      labelJa: String(form.get("labelJa") || ""),
      labelKo: String(form.get("labelKo") || ""),
      labelTh: String(form.get("labelTh") || ""),
      labelMs: String(form.get("labelMs") || ""),
      priceDelta: Number(form.get("priceDelta") || 0),
      sortOrder: Number(form.get("sortOrder") || 0),
      isActive: form.get("isActive") === "on",
    });
    setEditingNoteId(null);
    event.currentTarget.reset();
  }

  function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertProductNoteGroup({
      id: editingGroup?.id,
      name: String(form.get("name") || ""),
      nameVi: String(form.get("nameVi") || ""),
      nameEn: String(form.get("nameEn") || ""),
      nameJa: String(form.get("nameJa") || ""),
      nameKo: String(form.get("nameKo") || ""),
      nameTh: String(form.get("nameTh") || ""),
      nameMs: String(form.get("nameMs") || ""),
      productIds: form.getAll("productIds").map(String),
      noteOptionIds: form.getAll("noteOptionIds").map(String),
      selectionMode: String(form.get("selectionMode") || "MULTIPLE") as ProductNoteGroup["selectionMode"],
      isRequired: form.get("isRequired") === "on",
      sortOrder: Number(form.get("sortOrder") || 0),
      isActive: form.get("isActive") === "on",
    });
    setEditingGroupId(null);
    event.currentTarget.reset();
  }

  async function importNotes(event: ChangeEvent<HTMLInputElement>) {
    const rows = await readCsvRows(event);
    if (rows.length > 0) importNotesFromRows(rows);
  }

  async function importNoteGroups(event: ChangeEvent<HTMLInputElement>) {
    const rows = await readCsvRows(event);
    if (rows.length > 0) importNoteGroupsFromRows(rows);
  }

  function toggleGroupTree(groupId: string) {
    setExpandedGroups((current) => {
      const next = new Set(current);
      next.has(groupId) ? next.delete(groupId) : next.add(groupId);
      return next;
    });
  }

  function removeNote(noteId: string) {
    if (!window.confirm("確定刪除此單一註記？此註記會同步從所有註記群組移除。")) return;
    deleteProductNoteOption(noteId);
    setEditingNoteId(null);
  }

  function removeGroup(groupId: string) {
    if (!window.confirm("確定刪除此註記群組？單一註記品項會保留。")) return;
    deleteProductNoteGroup(groupId);
    setEditingGroupId(null);
    setExpandedGroups((current) => {
      const next = new Set(current);
      next.delete(groupId);
      return next;
    });
  }

  return (
    <section>
      <PageHeader title="註記管理" eyebrow="Product Notes">
        <button className="secondary-button" onClick={() => downloadText("vietorder-notes.csv", toCsv(noteExportRows(notes)))}><Download size={17} />匯出註記</button>
        <button className="secondary-button" onClick={() => noteImportRef.current?.click()}><Upload size={17} />匯入註記</button>
        <input ref={noteImportRef} data-testid="note-import-input" type="file" accept=".csv,text/csv" hidden onChange={importNotes} />
        <button className="secondary-button" onClick={() => downloadText("vietorder-note-groups.csv", toCsv(noteGroupExportRows(data)))}><Download size={17} />匯出群組</button>
        <button className="secondary-button" onClick={() => groupImportRef.current?.click()}><Upload size={17} />匯入群組</button>
        <input ref={groupImportRef} data-testid="note-group-import-input" type="file" accept=".csv,text/csv" hidden onChange={importNoteGroups} />
        <button className="secondary-button" onClick={() => { setEditingNoteId(null); setEditingGroupId(null); }}><Plus size={17} />新增</button>
      </PageHeader>
      <div className="admin-grid">
        <form className="panel form-grid" key={editingNote?.id || "new-note"} onSubmit={submitNote}>
          <h2>{editingNote ? "編輯單一註記" : "新增單一註記"}</h2>
          <label>註記名稱<input name="label" required placeholder="例如 加辣、不要生菜" defaultValue={editingNote?.label || ""} /></label>
          <label>越文<input name="labelVi" defaultValue={editingNote?.labelVi || ""} /></label>
          <label>英文<input name="labelEn" defaultValue={editingNote?.labelEn || ""} /></label>
          <label>日文<input name="labelJa" defaultValue={editingNote?.labelJa || ""} /></label>
          <label>韓文<input name="labelKo" defaultValue={editingNote?.labelKo || ""} /></label>
          <label>泰文<input name="labelTh" defaultValue={editingNote?.labelTh || ""} /></label>
          <label>馬來文<input name="labelMs" defaultValue={editingNote?.labelMs || ""} /></label>
          <label>金額調整<input name="priceDelta" type="number" step={1} defaultValue={editingNote?.priceDelta || 0} /></label>
          <label>排序<input name="sortOrder" type="number" min={0} defaultValue={editingNote?.sortOrder || 0} /></label>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={editingNote?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存註記</button>
          {editingNote && <button className="danger-button" data-testid="delete-note-option-button" type="button" onClick={() => removeNote(editingNote.id)}><Trash2 size={17} />刪除註記</button>}
        </form>
        <form className="panel form-grid" key={editingGroup?.id || "new-group"} onSubmit={submitGroup}>
          <h2>{editingGroup ? "編輯註記群組" : "新增註記群組"}</h2>
          <label>群組名稱<input name="name" required placeholder="例如 辣度、加購品項" defaultValue={editingGroup?.name || ""} /></label>
          <label>越文<input name="nameVi" defaultValue={editingGroup?.nameVi || ""} /></label>
          <label>英文<input name="nameEn" defaultValue={editingGroup?.nameEn || ""} /></label>
          <label>日文<input name="nameJa" defaultValue={editingGroup?.nameJa || ""} /></label>
          <label>韓文<input name="nameKo" defaultValue={editingGroup?.nameKo || ""} /></label>
          <label>泰文<input name="nameTh" defaultValue={editingGroup?.nameTh || ""} /></label>
          <label>馬來西亞文<input name="nameMs" defaultValue={editingGroup?.nameMs || ""} /></label>
          <label>選擇模式<select name="selectionMode" defaultValue={editingGroup?.selectionMode || "MULTIPLE"}><option value="SINGLE">單選</option><option value="MULTIPLE">多選</option></select></label>
          <label className="checkbox-line"><input name="isRequired" type="checkbox" defaultChecked={editingGroup?.isRequired || false} />必填</label>
          <label>排序<input name="sortOrder" type="number" min={0} defaultValue={editingGroup?.sortOrder || 0} /></label>
          <fieldset className="check-grid">
            <legend>對應商品</legend>
            <div className="grouped-selector">
              {productGroupsByCategory.map(({ category, products: groupedProducts }) => (
                <details key={category.id} open={Boolean(editingGroup?.productIds.some((productId) => groupedProducts.some((product) => product.id === productId)))}>
                  <summary>{category.nameZh}<span>{groupedProducts.length} 品項</span></summary>
                  <div className="selector-options">
                    {groupedProducts.map((product) => <label className="checkbox-line" key={product.id}><input name="productIds" type="checkbox" value={product.id} defaultChecked={editingGroup?.productIds.includes(product.id) || false} />{product.nameZh}</label>)}
                  </div>
                </details>
              ))}
            </div>
          </fieldset>
          <fieldset className="check-grid">
            <legend>包含註記品項</legend>
            <div className="note-option-picker">
              {notes.map((note) => (
                <div className="note-option-choice" key={note.id}>
                  <label className="checkbox-line"><input name="noteOptionIds" type="checkbox" value={note.id} defaultChecked={editingGroup?.noteOptionIds.includes(note.id) || false} /></label>
                  <button className="note-edit-link" type="button" onClick={() => setEditingNoteId(note.id)}>
                    <span>{note.label}</span>
                    <strong>{formatMoney(note.priceDelta || 0)}</strong>
                  </button>
                </div>
              ))}
            </div>
          </fieldset>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={editingGroup?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存群組</button>
          {editingGroup && <button className="danger-button" data-testid="delete-note-group-button" type="button" onClick={() => removeGroup(editingGroup.id)}><Trash2 size={17} />刪除群組</button>}
        </form>
      </div>
      <div className="panel">
        <h2>註記群組結構</h2>
        <div className="note-tree">
          {groups.map((group) => (
            <section className="note-tree-group" key={group.id}>
              <div className="note-tree-header">
                <button className="group-toggle" type="button" onClick={() => toggleGroupTree(group.id)}>
                  {expandedGroups.has(group.id) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  <strong>{group.name}</strong>
                  <span>{group.selectionMode === "SINGLE" ? "單選" : "多選"} · {group.isRequired ? "必填" : "選填"} · 商品 {group.productIds.length} 個</span>
                </button>
                <button className="secondary-button" type="button" onClick={() => setEditingGroupId(group.id)}>編輯群組</button>
                <button className="icon-button" title="啟用切換" onClick={() => toggleProductNoteGroup(group.id)}>{group.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}</button>
                <button className="icon-button danger-icon" title="刪除群組" onClick={() => removeGroup(group.id)}><Trash2 size={18} /></button>
              </div>
              {expandedGroups.has(group.id) && (
                <div className="note-tree-options">
                  {group.noteOptionIds.map((id) => notes.find((note) => note.id === id)).filter(Boolean).map((note) => (
                    <div className="admin-list-row" key={note!.id}>
                      <button className="row-main" type="button" onClick={() => setEditingNoteId(note!.id)}>
                        <span>{note!.label}<em>{note!.isActive ? "啟用" : "停用"}</em></span>
                        <strong>{formatMoney(note!.priceDelta || 0)}</strong>
                      </button>
                      <button className="icon-button" title="啟用切換" onClick={() => toggleProductNoteOption(note!.id)}>{note!.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}</button>
                      <button className="icon-button danger-icon" title="刪除註記" onClick={() => removeNote(note!.id)}><Trash2 size={18} /></button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoriesAdminPage() {
  const { data, deleteCategory, toggleCategory, upsertCategory } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertCategory({
      id: editing?.id,
      nameZh: String(form.get("nameZh") || ""),
      nameVi: String(form.get("nameVi") || ""),
      nameEn: String(form.get("nameEn") || ""),
      nameJa: String(form.get("nameJa") || ""),
      nameKo: String(form.get("nameKo") || ""),
      nameTh: String(form.get("nameTh") || ""),
      nameMs: String(form.get("nameMs") || ""),
      sortOrder: Number(form.get("sortOrder") || 0),
      isActive: form.get("isActive") === "on",
    });
    setEditing(null);
    setDeleteError("");
    event.currentTarget.reset();
  }

  function removeCategory(category: Category) {
    setDeleteError("");
    if (!window.confirm(`確認刪除分類 ${category.nameZh}？`)) return;
    const deleted = deleteCategory(category.id);
    if (!deleted) setDeleteError("此分類仍有商品，請先移動或刪除商品後再刪除分類。");
    if (editing?.id === category.id) setEditing(null);
  }

  return (
    <section>
      <PageHeader title="分類管理" eyebrow="Categories" />
      <div className="admin-grid">
        <form className="panel form-grid" key={editing?.id || "new-category"} onSubmit={submit}>
          <h2>{editing ? "編輯分類" : "新增分類"}</h2>
          <label>中文名稱<input name="nameZh" required defaultValue={editing?.nameZh || ""} /></label>
          <label>越文名稱<input name="nameVi" defaultValue={editing?.nameVi || ""} /></label>
          <label>英文名稱<input name="nameEn" defaultValue={editing?.nameEn || ""} /></label>
          <label>日文名稱<input name="nameJa" defaultValue={editing?.nameJa || ""} /></label>
          <label>韓文名稱<input name="nameKo" defaultValue={editing?.nameKo || ""} /></label>
          <label>泰文名稱<input name="nameTh" defaultValue={editing?.nameTh || ""} /></label>
          <label>馬來文名稱<input name="nameMs" defaultValue={editing?.nameMs || ""} /></label>
          <label>排序<input name="sortOrder" type="number" min={0} defaultValue={editing?.sortOrder || 0} /></label>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={editing?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存分類</button>
        </form>
        <div className="panel">
          <h2>分類列表</h2>
          {deleteError && <p className="form-error">{deleteError}</p>}
          <div className="admin-list">
            {data.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((category) => (
              <div className="admin-list-row" key={category.id}>
                <button className="row-main" onClick={() => setEditing(category)}>
                  <span>{category.nameZh}<em>{category.nameVi || category.nameEn}</em></span>
                  <strong>#{category.sortOrder}</strong>
                </button>
                <button className="icon-button" title="啟用切換" onClick={() => toggleCategory(category.id)}>{category.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}</button>
                <button className="icon-button danger-icon" title="刪除分類" onClick={() => removeCategory(category)}><Trash2 size={18} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function SettingsPage() {
  const { currentUser, data, deleteBranch, deletePaymentMethod, deleteUser, resetDemoData, updateIntegration, updateStoreSettings, upsertBranch, upsertPaymentMethod, upsertUser } = useStore();
  const isHeadquarters = isHeadquartersData(data);
  const canManageHq = canManageHeadquarters(currentUser, data);
  const [branchEditing, setBranchEditing] = useState<Branch | null>(null);
  const [paymentEditing, setPaymentEditing] = useState<PaymentOption | null>(null);
  const [userEditing, setUserEditing] = useState<User | null>(null);
  const [settingsError, setSettingsError] = useState("");

  function submitStoreSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      updateStoreSettings({
        cancelPin: String(form.get("cancelPin") || ""),
        enabledOrderTypes: form.getAll("enabledOrderTypes").map(String) as OrderType[],
      });
      setSettingsError("");
    } catch {
      setSettingsError("取消訂單 PIN 必須是 4 位數字。");
    }
  }

  function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertPaymentMethod({
      id: paymentEditing?.id,
      label: String(form.get("label") || ""),
      linkedPlatforms: form.getAll("linkedPlatforms").map(String) as IntegrationSetting["platform"][],
      availableInPos: form.get("availableInPos") === "on",
      availableInQr: form.get("availableInQr") === "on",
      isActive: form.get("isActive") === "on",
    });
    setPaymentEditing(null);
    event.currentTarget.reset();
  }

  function submitBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    upsertBranch({
      id: branchEditing?.id,
      name: String(form.get("name") || ""),
      code: String(form.get("code") || ""),
      isActive: form.get("isActive") === "on",
    });
    setBranchEditing(null);
    event.currentTarget.reset();
  }

  async function submitUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await upsertUser({
      id: userEditing?.id,
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      role: String(form.get("role") || "STAFF") as Role,
      password: String(form.get("password") || ""),
      isActive: form.get("isActive") === "on",
    });
    setUserEditing(null);
    event.currentTarget.reset();
  }

  function removeUser(user: User) {
    const activeOwners = data.users.filter((candidate) => candidate.role === "OWNER" && candidate.isActive);
    if (user.role === "OWNER" && activeOwners.length <= 1) {
      window.alert("至少需要保留一組啟用中的店主帳號，請先新增另一組店主帳號。");
      return;
    }
    deleteUser(user.id);
    setUserEditing(null);
  }

  function submitIntegration(event: FormEvent<HTMLFormElement>, platform: IntegrationSetting["platform"]) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateIntegration({
      platform,
      enabled: form.get("enabled") === "on",
      menuSyncEnabled: form.get("menuSyncEnabled") === "on",
      orderSyncEnabled: form.get("orderSyncEnabled") === "on",
      clientId: String(form.get("clientId") || "").trim() || undefined,
      clientSecret: String(form.get("clientSecret") || "").trim() || undefined,
      chainId: String(form.get("chainId") || "").trim() || undefined,
      storeId: String(form.get("storeId") || "").trim() || undefined,
      webhookSecret: String(form.get("webhookSecret") || "").trim() || undefined,
      printConnectionMode: String(form.get("printConnectionMode") || "CLOUDPRNT") as IntegrationSetting["printConnectionMode"],
      bluetoothDeviceName: String(form.get("bluetoothDeviceName") || "").trim() || undefined,
    });
  }

  return (
    <section>
      <PageHeader title={canManageHq ? "總部設定" : "分店設定"} eyebrow="Settings" />
      <p className="muted" data-testid="settings-scope-notice">
        {canManageHq ? "總部 OWNER：可管理分店、跨店統計與總部層級設定。" : "分店 OWNER：僅可管理目前分店的商品、帳號、付款與營運設定，不會顯示總部資料。"}
      </p>
      <div className="two-column">
        {canManageHq && (
          <form className="panel form-grid" data-testid="headquarters-branch-panel" key={branchEditing?.id || "new-branch"} onSubmit={submitBranch}>
            <h2>總部 / 分店</h2>
            <p className="muted">總部：{data.organization.name}</p>
            <label>分店名稱<input name="name" required defaultValue={branchEditing?.name || ""} /></label>
            <label>分店代碼<input name="code" required defaultValue={branchEditing?.code || ""} /></label>
            <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={branchEditing?.isActive ?? true} />啟用</label>
            <button className="primary-button" type="submit"><Save size={17} />儲存分店</button>
            {branchEditing && branchEditing.id !== data.store.id && <button className="danger-button" type="button" onClick={() => { deleteBranch(branchEditing.id); setBranchEditing(null); }}>刪除分店</button>}
            <div className="admin-list">{(data.branches || []).map((branch) => <div className="admin-list-row" key={branch.id}><button className="row-main" type="button" onClick={() => setBranchEditing(branch)}><span>{branch.name}<em>{branch.code} · {branch.isActive ? "啟用" : "停用"}</em></span></button></div>)}</div>
          </form>
        )}
        <form className="panel form-grid" onSubmit={submitStoreSettings}>
          <h2>{data.store.name}</h2>
          <p className="muted">時區：{data.store.timezone}</p>
          <p className="muted">幣別：{data.store.currency}</p>
          <label>取消訂單 PIN<input name="cancelPin" inputMode="numeric" maxLength={4} pattern="\d{4}" defaultValue={data.store.cancelPin} /></label>
          <fieldset className="check-grid">
            <legend>開放點餐類型</legend>
            {(["DINE_IN", "TAKEOUT", "DELIVERY"] as OrderType[]).map((type) => <label className="checkbox-line" key={type}><input name="enabledOrderTypes" type="checkbox" value={type} defaultChecked={(data.store.enabledOrderTypes || []).includes(type)} />{orderTypeLabel[type]}</label>)}
          </fieldset>
          {settingsError && <p className="form-error">{settingsError}</p>}
          <button className="primary-button" type="submit"><Save size={17} />儲存設定</button>
          {canManageHq && <button className="danger-button" data-testid="reset-store-button" type="button" onClick={resetDemoData}>重置示範資料</button>}
        </form>
        <form className="panel form-grid" key={paymentEditing?.id || "new-payment"} onSubmit={submitPayment}>
          <h2>結帳模組</h2>
          <label>收款方式名稱<input name="label" required defaultValue={paymentEditing?.label || ""} /></label>
          <fieldset className="check-grid">
            <legend>外送平台對應</legend>
            {[...deliveryPlatforms, ...mobilePayPlatforms].map((platform) => <label className="checkbox-line" key={platform}><input name="linkedPlatforms" type="checkbox" value={platform} defaultChecked={(paymentEditing?.linkedPlatforms || []).includes(platform)} />{integrationLabels[platform]}</label>)}
          </fieldset>
          <fieldset className="check-grid">
            <legend>顯示位置</legend>
            <label className="checkbox-line"><input name="availableInPos" type="checkbox" defaultChecked={paymentEditing?.availableInPos ?? true} />POS 點餐結帳可用</label>
            <label className="checkbox-line"><input name="availableInQr" type="checkbox" defaultChecked={paymentEditing?.availableInQr ?? false} />客戶 QR 付款可用</label>
          </fieldset>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={paymentEditing?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存結帳模組</button>
          <div className="chip-row">{(data.store.paymentMethods || []).map((method) => <button className="chip" type="button" key={method.id} onClick={() => setPaymentEditing(method)}>{method.label}{method.linkedPlatforms?.length ? ` · ${method.linkedPlatforms.map((platform) => integrationLabels[platform]).join(", ")}` : ""} · {(method.availableInPos ?? true) ? "POS" : ""}{method.availableInQr ? " QR" : ""}{method.isActive ? "" : " · 停用"}</button>)}</div>
          {paymentEditing && <button className="danger-button" type="button" onClick={() => { deletePaymentMethod(paymentEditing.id); setPaymentEditing(null); }}>刪除結帳模組</button>}
        </form>
      </div>
      <div className="two-column">
        <form className="panel form-grid" key={userEditing?.id || "new-user"} onSubmit={submitUser}>
          <h2>帳號管理</h2>
          <label>姓名<input name="name" required defaultValue={userEditing?.name || ""} /></label>
          <label>Email<input name="email" type="email" required defaultValue={userEditing?.email || ""} /></label>
          <label>密碼<input name="password" type="password" placeholder={userEditing ? "不變更請留空" : "必填"} required={!userEditing} /></label>
          <label>權限<select name="role" defaultValue={userEditing?.role || "STAFF"}><option value="OWNER">店主</option><option value="MANAGER">店長</option><option value="STAFF">員工</option><option value="KITCHEN">廚房</option></select></label>
          <label className="checkbox-line"><input name="isActive" type="checkbox" defaultChecked={userEditing?.isActive ?? true} />啟用</label>
          <button className="primary-button" type="submit"><Save size={17} />儲存帳號</button>
          {userEditing && <button className="danger-button" type="button" onClick={() => removeUser(userEditing)}>刪除帳號</button>}
        </form>
        <div className="panel">
          <h2>帳號列表</h2>
          <div className="admin-list">{data.users.map((user) => <div className="admin-list-row" key={user.id}><button className="row-main" onClick={() => setUserEditing(user)}><span>{user.name}<em>{user.email} · {roleLabel[user.role]} · {user.isActive ? "啟用" : "停用"}</em></span></button></div>)}</div>
        </div>
      </div>
      <div className="panel">
        <h2>外部整合</h2>
        <p className="muted">MC-Print3 可使用 CloudPRNT 或 Bluetooth Companion；foodpanda 與 Uber Eats 使用官方 API 憑證與 webhook，不支援直接用店家帳號密碼同步。</p>
        <div className="integration-grid">
          {integrationPlatforms.map((platform) => {
            const integration = integrationDefault(platform, data);
            return (
              <form className="integration-card form-grid" key={platform} onSubmit={(event) => submitIntegration(event, platform)}>
                <h3>{integrationLabels[platform]}</h3>
                <label className="checkbox-line"><input name="enabled" type="checkbox" defaultChecked={integration.enabled} />啟用整合</label>
                <div className="check-grid">
                  <label className="checkbox-line"><input name="orderSyncEnabled" type="checkbox" defaultChecked={integration.orderSyncEnabled} />接收訂單</label>
                  <label className="checkbox-line"><input name="menuSyncEnabled" type="checkbox" defaultChecked={integration.menuSyncEnabled} />菜單同步</label>
                </div>
                {platform === "MC_PRINT3" ? (
                  <>
                    <label>列印連線模式<select name="printConnectionMode" defaultValue={integration.printConnectionMode || "CLOUDPRNT"}><option value="CLOUDPRNT">CloudPRNT / LAN</option><option value="BLUETOOTH_COMPANION">Bluetooth Companion / 平板手機藍芽</option></select></label>
                    <label>藍芽裝置名稱<input name="bluetoothDeviceName" placeholder="mC-Print3-XXXXX" defaultValue={integration.bluetoothDeviceName || ""} /></label>
                    <div className="endpoint-list"><span>CloudPRNT URL</span><code>/api/cloudprnt</code><span>Bluetooth Companion Queue</span><code>/api/print-jobs?status=PENDING</code><span>完成回報</span><code>PATCH /api/print-jobs/:id</code></div>
                  </>
                ) : platform === "LINE_PAY" ? (
                  <>
                    <label>Channel ID<input name="clientId" defaultValue={integration.clientId || ""} /></label>
                    <label>Channel Secret<input name="clientSecret" type="password" defaultValue={integration.clientSecret || ""} /></label>
                    <label>Confirm / Return URL<input name="storeId" placeholder="https://your-domain/payment/linepay/confirm" defaultValue={integration.storeId || ""} /></label>
                    <div className="endpoint-list"><span>需要提供</span><code>LINE Pay 商家 Channel ID、Channel Secret、正式網域 HTTPS URL</code></div>
                  </>
                ) : platform === "JKO_PAY" ? (
                  <>
                    <label>Store ID<input name="storeId" defaultValue={integration.storeId || ""} /></label>
                    <label>API Key<input name="clientId" defaultValue={integration.clientId || ""} /></label>
                    <label>Secret Key<input name="clientSecret" type="password" defaultValue={integration.clientSecret || ""} /></label>
                    <div className="endpoint-list"><span>需要提供</span><code>街口 Store ID、API Key、Secret Key、正式網域 HTTPS URL</code></div>
                  </>
                ) : (
                  <>
                    <label>Client ID<input name="clientId" defaultValue={integration.clientId || ""} /></label>
                    <label>Client Secret<input name="clientSecret" type="password" defaultValue={integration.clientSecret || ""} /></label>
                    {platform === "FOODPANDA" && <label>Chain ID<input name="chainId" defaultValue={integration.chainId || ""} /></label>}
                    <label>Store / Vendor ID<input name="storeId" defaultValue={integration.storeId || ""} /></label>
                    <label>Webhook Secret<input name="webhookSecret" type="password" defaultValue={integration.webhookSecret || ""} /></label>
                    <div className="endpoint-list"><span>Webhook URL</span><code>{platform === "FOODPANDA" ? "/api/external/foodpanda/orders" : "/api/external/ubereats/webhooks"}</code><span>菜單 Payload</span><code>{platform === "FOODPANDA" ? "/api/external/menu/foodpanda" : "/api/external/menu/ubereats"}</code></div>
                  </>
                )}
                <button className="primary-button" type="submit"><Save size={17} />儲存整合</button>
              </form>
            );
          })}
        </div>
      </div>
    </section>
  );
}
