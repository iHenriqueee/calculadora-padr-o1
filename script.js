const form = document.getElementById("product-form");
const productList = document.getElementById("product-list");
const selectedCount = document.getElementById("selected-count");
const soldTotal = document.getElementById("sold-total");
const confirmSaleButton = document.getElementById("confirm-sale");
const exportButton = document.getElementById("export-data");
const importButton = document.getElementById("import-data");
const recipientName = document.getElementById("recipient-name");
const organizationName = document.getElementById("organization-name");
const salesLog = document.getElementById("sales-log");
const logCount = document.getElementById("log-count");
const themeToggle = document.getElementById("theme-toggle");
const adminToggle = document.getElementById("admin-toggle");
const adminStatus = document.getElementById("admin-status");
const clearList = document.getElementById("clear-list");
const clearSalesLogButton = document.getElementById("clear-sales-log");
const submitProductButton = document.getElementById("submit-product");
const cancelEditButton = document.getElementById("cancel-edit");
const adminMessage = document.getElementById("admin-message");
const STORAGE_KEY = "game-item-calculator-items";
const THEME_KEY = "game-item-calculator-theme";
const SALES_KEY = "game-item-calculator-sales";
const ADMIN_KEY = "game-item-calculator-admin";

let products = [];
let adminEnabled = localStorage.getItem(ADMIN_KEY) === "true";
let editingProductId = null;

function loadProducts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(value);
}

function getCategoryLabel(category) {
  return {
    pista: "Pista",
    aliado: "Aliado",
    parceria: "Parceria"
  }[category] || category;
}

function getProductPrice(product, dirtyMoney) {
  if (dirtyMoney && Number(product.priceDirty || 0) > 0) {
    return Number(product.priceDirty);
  }
  return Number(product.price);
}

function loadSales() {
  try {
    const stored = localStorage.getItem(SALES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function saveSales(sales) {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

function renderSalesLog() {
  const sales = loadSales();
  logCount.textContent = `${sales.length} ${sales.length === 1 ? "venda" : "vendas"}`;

  if (!sales.length) {
    salesLog.innerHTML = '<p class="sale-log-meta">Nenhuma venda registrada ainda.</p>';
    return;
  }

  salesLog.innerHTML = sales
    .map((sale) => `
      <article class="sale-log-item">
        <div>
          <strong>${sale.recipient}</strong>
          <div class="sale-log-meta">${sale.organization ? `Org.: ${sale.organization} • ` : ""}${sale.items} item${sale.items === 1 ? "" : "s"} • ${sale.date}</div>
        </div>
        <div class="price-tag">${formatCurrency(sale.total)}</div>
      </article>
    `)
    .join("");
}

function renderProducts() {
  productList.innerHTML = "";

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.dataset.id = product.id;
    card.dataset.name = product.name;
    card.dataset.price = product.price;
    card.dataset.discount = product.discount;
    card.dataset.category = product.category;
    card.dataset.priceDirty = product.priceDirty || 0;

    const baseValue = Number(product.price || 0);
    const dirtyValue = Number(product.priceDirty || 0);

    card.innerHTML = `
      <div class="product-info">
        <strong>${product.name}</strong>
        <span class="product-meta">Valor: ${formatCurrency(baseValue)} • Categoria: ${getCategoryLabel(product.category)} • ${dirtyValue > 0 ? `Dinheiro sujo: ${formatCurrency(dirtyValue)}` : "Sem preço especial para dinheiro sujo"}</span>
      </div>
      <div class="product-actions">
        <label class="select-row">
          <input type="checkbox" class="select-product" />
          Vender
        </label>
        <div class="qty-row">
          <label for="qty">Qtd</label>
          <input id="qty" class="quantity-input" type="number" min="1" value="1" disabled />
        </div>
        <span class="price-tag">${formatCurrency(baseValue)}</span>
        ${adminEnabled ? `
          <div class="admin-actions">
            <button class="ghost-btn small edit-product" type="button">Editar</button>
            <button class="remove-product" type="button">Remover</button>
          </div>
        ` : ""}
      </div>
    `;

    const selectInput = card.querySelector(".select-product");
    const quantityInput = card.querySelector(".quantity-input");

    selectInput.addEventListener("change", () => {
      quantityInput.disabled = !selectInput.checked;
      if (!selectInput.checked) {
        quantityInput.value = 1;
      }
      updateSummary();
    });

    quantityInput.addEventListener("input", updateSummary);

    if (adminEnabled) {
      card.querySelector(".edit-product").addEventListener("click", () => {
        populateForm(product);
      });
      card.querySelector(".remove-product").addEventListener("click", () => {
        removeProduct(product.id);
      });
    }

    productList.appendChild(card);
  });

  updateSummary();
}

function updateAdminUI() {
  const formControls = form.querySelectorAll("input, select, button");
  const canManage = adminEnabled;

  formControls.forEach((control) => {
    if (control.id === "theme-toggle" || control.id === "admin-toggle" || control.id === "export-data" || control.id === "import-data" || control.id === "clear-list") {
      return;
    }
    control.disabled = !canManage;
  });

  adminMessage.textContent = canManage
    ? "Você está no modo administrador. Pode cadastrar, editar e remover produtos."
    : "Acesso restrito: somente o administrador pode cadastrar ou editar produtos.";
  adminStatus.textContent = canManage ? "Modo administrador" : "Modo visitante";
  adminToggle.textContent = canManage ? "Sair do administrador" : "Entrar como administrador";
  cancelEditButton.classList.toggle("hidden", !editingProductId);

  if (!canManage) {
    submitProductButton.textContent = "Adicionar";
  }
}

function resetForm() {
  form.reset();
  document.getElementById("product-price-dirty").value = 0;
  document.getElementById("product-category").value = "pista";
  editingProductId = null;
  submitProductButton.textContent = "Adicionar";
  cancelEditButton.classList.add("hidden");
}

function populateForm(product) {
  document.getElementById("product-name").value = product.name;
  document.getElementById("product-price").value = product.price;
  document.getElementById("product-category").value = product.category;
  document.getElementById("product-price-dirty").value = product.priceDirty || 0;
  editingProductId = product.id;
  submitProductButton.textContent = "Salvar alterações";
  cancelEditButton.classList.remove("hidden");
}

function updateSummary() {
  const cards = [...productList.children];

  let selectedQuantity = 0;
  let saleValue = 0;

  const dirtyMoney = document.getElementById("sale-dirty-money").checked;

  cards.forEach((card) => {
    const price = Number(card.dataset.price || 0);
    const priceDirty = Number(card.dataset.priceDirty || 0);

    const isSelected = card.querySelector(".select-product").checked;
    if (isSelected) {
      const quantity = Number(card.querySelector(".quantity-input").value || 1);
      const unitPrice = dirtyMoney && priceDirty > 0 ? priceDirty : price;
      saleValue += unitPrice * quantity;
      selectedQuantity += 1;
    }
  });

  selectedCount.textContent = selectedQuantity;
  soldTotal.textContent = formatCurrency(saleValue);
}

function addOrUpdateProduct(event) {
  event.preventDefault();

  if (!adminEnabled) {
    return;
  }

  const name = document.getElementById("product-name").value.trim();
  const price = Number(document.getElementById("product-price").value);
  const category = document.getElementById("product-category").value;
  const priceDirty = Number(document.getElementById("product-price-dirty").value || 0);

  if (!name || Number.isNaN(price)) {
    return;
  }

  if (editingProductId) {
    products = products.map((product) => (product.id === editingProductId ? { ...product, name, price, category, priceDirty } : product));
  } else {
    products.push({ id: Date.now().toString(), name, price, category, priceDirty });
  }

  saveProducts();
  renderProducts();
  resetForm();
}

function removeProduct(productId) {
  if (!adminEnabled) {
    return;
  }

  products = products.filter((product) => product.id !== productId);
  saveProducts();
  renderProducts();
  if (editingProductId === productId) {
    resetForm();
  }
}

function confirmSale() {
  const selectedItems = [...productList.children].filter((card) => card.querySelector(".select-product").checked);
  const recipient = recipientName.value.trim();
  const organization = organizationName.value.trim();
  const dirtyMoney = document.getElementById("sale-dirty-money").checked;

  if (!selectedItems.length || !recipient) {
    return;
  }

  const totalValue = Number(soldTotal.textContent.replace(/[R$.]/g, "").replace(",", "."));
  const sales = loadSales();

  sales.unshift({
    recipient,
    organization,
    items: selectedItems.length,
    total: totalValue,
    dirtyMoney,
    date: new Date().toLocaleString("pt-BR")
  });

  saveSales(sales);
  renderSalesLog();
  recipientName.value = "";
  organizationName.value = "";
  document.getElementById("sale-dirty-money").checked = false;
}

function toggleTheme() {
  const currentTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  document.body.dataset.theme = currentTheme;
  themeToggle.textContent = currentTheme === "light" ? "🌙 Modo escuro" : "☀️ Modo claro";
  localStorage.setItem(THEME_KEY, currentTheme);
}

function toggleAdmin() {
  const password = prompt("Digite a senha de administrador:");
  if (password === "admin123") {
    adminEnabled = true;
    localStorage.setItem(ADMIN_KEY, "true");
    updateAdminUI();
    renderProducts();
  } else if (password !== null) {
    alert("Senha incorreta.");
  }
}

function logoutAdmin() {
  adminEnabled = false;
  localStorage.setItem(ADMIN_KEY, "false");
  updateAdminUI();
  renderProducts();
}

form.addEventListener("submit", addOrUpdateProduct);
clearList.addEventListener("click", () => {
  if (!adminEnabled) return;
  products = [];
  saveProducts();
  renderProducts();
});
clearSalesLogButton.addEventListener("click", () => {
  if (!adminEnabled) return;
  localStorage.removeItem(SALES_KEY);
  renderSalesLog();
});
confirmSaleButton.addEventListener("click", confirmSale);
exportButton.addEventListener("click", () => {
  const payload = {
    products,
    sales: loadSales()
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "calculadora-itens-export.json";
  link.click();
  URL.revokeObjectURL(url);
});

importButton.addEventListener("click", () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json";
  input.onchange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(reader.result);
        products = (payload.products || []).map((product) => ({
          ...product,
          id: product.id || `${Date.now()}-${Math.random()}`
        }));
        saveProducts();
        renderProducts();
        localStorage.setItem(SALES_KEY, JSON.stringify(payload.sales || []));
        renderSalesLog();
      } catch (error) {
        alert("Arquivo inválido.");
      }
    };
    reader.readAsText(file);
  };
  input.click();
});

themeToggle.addEventListener("click", toggleTheme);
document.getElementById("sale-dirty-money").addEventListener("change", updateSummary);
adminToggle.addEventListener("click", () => {
  if (adminEnabled) {
    logoutAdmin();
  } else {
    toggleAdmin();
  }
});
cancelEditButton.addEventListener("click", () => {
  resetForm();
});

const savedTheme = localStorage.getItem(THEME_KEY) || "light";
document.body.dataset.theme = savedTheme;
themeToggle.textContent = savedTheme === "light" ? "🌙 Modo escuro" : "☀️ Modo claro";

products = loadProducts();
updateAdminUI();
renderProducts();
renderSalesLog();
