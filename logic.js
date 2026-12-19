// 1. Klaseis dedomenwn kai apothikeusis proiontwn (Product & ProductStore)

class Product {
    constructor(name, category, price, available, id = Date.now()) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.price = Number(price);
        this.available = Boolean(available);
    }
}

class ProductStore {
    constructor() {
        this.products = this.loadProducts();
    }

    // Prosthiki neou proiontos
    addProduct(product) {
        this.products.push(product);
        this.saveProducts();
    }

    // Diagrafi proiontos me vasi to id
    deleteProduct(id) {
        this.products = this.products.filter(product => product.id !== id);
        this.saveProducts();
    }

    // Epanafwra diagrafmenou proiontos stin arxiki tou thesi (gia to Undo)
    restoreProduct(product, index) {
        if (this.products.some(p => p.id === product.id)) return;
        const safeIndex = Math.max(0, Math.min(index, this.products.length));
        this.products.splice(safeIndex, 0, product);
        this.saveProducts();
    }

    // Epeksergasia yparxontos proiontos
    updateProduct(id, updatedProduct) {
        const index = this.products.findIndex(product => product.id === id);
        if (index !== -1) {
            updatedProduct.id = id;
            this.products[index] = updatedProduct;
            this.saveProducts();
        }
    }

    // Apothikeusi pinaka proiontwn ws JSON sto localStorage
    saveProducts() {
        localStorage.setItem("products", JSON.stringify(this.products));
    }

    // Fortosi apo localStorage me try/catch gia prostasia apo katestrammena dedomena
    loadProducts() {
        try {
            const savedProducts = localStorage.getItem("products");
            if (!savedProducts) return [];
            const parsed = JSON.parse(savedProducts);
            if (!Array.isArray(parsed)) return [];
            return parsed.map(
                p => new Product(p.name, p.category, p.price, p.available, p.id)
            );
        } catch (error) {
            return [];
        }
    }
}

// 2. Klaseis xristwn (User & UserStore)

class User {
    constructor(firstName, lastName, email, role, registerDate, password) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.role = role;
        this.registerDate = registerDate;
        this.password = password;
    }
}

class UserStore {
    constructor() {
        this.users = this.loadUsers();
    }

    // Prosthiki neou xristi (aporriptei diplotypo email)
    addUser(user) {
        if (this.findUserByEmail(user.email)) return false;
        this.users.push(user);
        this.saveUsers();
        return true;
    }

    // Anazitisi xristi me email (gia elegxo monadikotitas)
    findUserByEmail(email) {
        const cleanEmail = email.trim().toLowerCase();
        return this.users.find(u => u.email.toLowerCase() === cleanEmail);
    }

    // Anazitisi xristwn me vasi onoma, epwnymo i email
    searchUsers(text) {
        const query = text.trim().toLowerCase();
        if (query === "") return [...this.users];
        return this.users.filter(u =>
            u.firstName.toLowerCase().includes(query) ||
            u.lastName.toLowerCase().includes(query) ||
            u.email.toLowerCase().includes(query)
        );
    }

    // Enimerwsi stoixeiwn xristi (to email einai to monadiko kleidi)
    updateUser(email, updatedData) {
        const index = this.users.findIndex(
            u => u.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (index === -1) return false;
        const current = this.users[index];
        this.users[index] = new User(
            updatedData.firstName ?? current.firstName,
            updatedData.lastName ?? current.lastName,
            current.email,
            updatedData.role ?? current.role,
            updatedData.registerDate ?? current.registerDate,
            updatedData.password ?? current.password
        );
        this.saveUsers();
        return true;
    }

    // Diagrafi xristi
    deleteUser(email) {
        const cleanEmail = email.trim().toLowerCase();
        const before = this.users.length;
        this.users = this.users.filter(u => u.email.toLowerCase() !== cleanEmail);
        if (this.users.length === before) return false;
        this.saveUsers();
        return true;
    }

    // Apothikeusi xristwn ws JSON sto localStorage
    saveUsers() {
        localStorage.setItem("users", JSON.stringify(this.users));
    }

    // Fortosi xristwn apo localStorage me try/catch
    loadUsers() {
        try {
            const savedUsers = localStorage.getItem("users");
            if (!savedUsers) return [];
            const parsed = JSON.parse(savedUsers);
            if (!Array.isArray(parsed)) return [];
            return parsed.map(
                u => new User(
                    u.firstName,
                    u.lastName,
                    u.email,
                    u.role,
                    u.registerDate,
                    u.password
                )
            );
        } catch (error) {
            return [];
        }
    }
}

// 3. Diaxeirisi katalogou proiontwn (CRUD, KPIs, filtra, sort, undo & JSON)

const productForm = document.getElementById("productForm");
const productNameInput = document.getElementById("productName");
const categoryInput = document.getElementById("category");
const priceInput = document.getElementById("price");
const availableInput = document.getElementById("available");
const productSubmitBtn = document.getElementById("productSubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const productTableBody = document.getElementById("productTableBody");
const searchInput = document.getElementById("search");
const categoryFilter = document.getElementById("categoryFilter");
const noProductsMessage = document.getElementById("noProductsMessage");

const sortName = document.getElementById("sortName");
const sortCategory = document.getElementById("sortCategory");
const sortPrice = document.getElementById("sortPrice");
const sortAvailable = document.getElementById("sortAvailable");

// Stoixeia gia to bonus anairesis diagrafis
const undoBar = document.getElementById("undoBar");
const undoMessage = document.getElementById("undoMessage");
const undoDeleteBtn = document.getElementById("undoDeleteBtn");
const dismissUndoBtn = document.getElementById("dismissUndoBtn");

// Stoixeia gia to bonus eksagwgis kai eisagwgis JSON
const exportJsonBtn = document.getElementById("exportJsonBtn");
const importJsonBtn = document.getElementById("importJsonBtn");
const importJsonInput = document.getElementById("importJsonInput");
const jsonStatusMessage = document.getElementById("jsonStatusMessage");

const VALID_CATEGORIES = ["electronics", "books", "clothing", "other"];
const UNDO_SECONDS = 7;

const productStore = new ProductStore();

let editingProductId = null;
let currentSortField = null;
let isAscending = true;

let lastDeletedProduct = null;
let lastDeletedIndex = -1;
let undoTimeout = null;
let undoInterval = null;

// Enimerwsi twn 4 kartwn statistikwn
function updateStats() {
    const all = productStore.products;
    const total = all.length;
    const availableCount = all.filter(p => p.available).length;
    const uniqueCategories = new Set(all.map(p => p.category)).size;
    const avgPrice = total > 0
        ? all.reduce((sum, p) => sum + p.price, 0) / total
        : 0;

    document.getElementById("statTotal").textContent = total;
    document.getElementById("statAvailable").textContent = availableCount;
    document.getElementById("statCategories").textContent = uniqueCategories;
    document.getElementById("statAvgPrice").textContent = avgPrice.toFixed(2) + " €";
}

// Katharismos timers tou undo
function clearUndoTimers() {
    if (undoTimeout !== null) {
        clearTimeout(undoTimeout);
        undoTimeout = null;
    }
    if (undoInterval !== null) {
        clearInterval(undoInterval);
        undoInterval = null;
    }
}

// Krypsimo tis mparas anairesis
function hideUndoBar() {
    clearUndoTimers();
    lastDeletedProduct = null;
    lastDeletedIndex = -1;
    undoBar.hidden = true;
}

// Emfanisi mparas anairesis me antistrofi metrisi
function showUndoBar(product) {
    clearUndoTimers();
    let secondsLeft = UNDO_SECONDS;
    undoMessage.textContent = `Διαγράφηκε το προϊόν "${product.name}". (${secondsLeft} δευτ.)`;
    undoBar.hidden = false;

    undoInterval = setInterval(function () {
        secondsLeft--;
        if (secondsLeft > 0) {
            undoMessage.textContent = `Διαγράφηκε το προϊόν "${product.name}". (${secondsLeft} δευτ.)`;
        }
    }, 1000);

    undoTimeout = setTimeout(function () {
        hideUndoBar();
    }, UNDO_SECONDS * 1000);
}

// Emfanisi minimatos katastasis gia eksagwgi/eisagwgi JSON
function showJsonStatus(message, type = "success") {
    jsonStatusMessage.textContent = message;
    jsonStatusMessage.className = `json-status json-status-${type}`;
    jsonStatusMessage.hidden = false;
}

// Ypoboli formas proiontos (prosthiki i enimerwsi)
productForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = productNameInput.value.trim();
    const category = categoryInput.value;
    const price = Number(priceInput.value);
    const available = availableInput.checked;

    if (name.length < 2) {
        alert("Το όνομα προϊόντος πρέπει να έχει τουλάχιστον 2 χαρακτήρες.");
        productNameInput.focus();
        return;
    }

    const product = new Product(name, category, price, available);

    if (editingProductId === null) {
        productStore.addProduct(product);
    } else {
        productStore.updateProduct(editingProductId, product);
        resetEditState();
    }

    productForm.reset();
    availableInput.checked = true;
    applyFilters();
});

// Epanafora katastasis edit
function resetEditState() {
    editingProductId = null;
    productSubmitBtn.textContent = "Προσθήκη προϊόντος";
    cancelEditBtn.hidden = true;
}

cancelEditBtn.addEventListener("click", function () {
    productForm.reset();
    availableInput.checked = true;
    resetEditState();
});

// Emfanisi proiontwn ston pinaka me badges kai koumpia energeiwn
function renderProducts(productsToDisplay) {
    updateStats();
    productTableBody.innerHTML = "";

    if (productsToDisplay.length === 0) {
        noProductsMessage.hidden = false;
        return;
    }

    noProductsMessage.hidden = true;

    for (const product of productsToDisplay) {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = product.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = product.category;

        const priceCell = document.createElement("td");
        priceCell.textContent = product.price.toFixed(2) + " €";

        const availableCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = product.available
            ? "badge badge-available"
            : "badge badge-unavailable";
        badge.textContent = product.available ? "Διαθέσιμο" : "Εξαντλημένο";
        availableCell.appendChild(badge);

        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Επεξεργασία";
        editButton.type = "button";
        editButton.className = "action-btn btn-edit";
        editButton.addEventListener("click", function () {
            editProduct(product.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Διαγραφή";
        deleteButton.type = "button";
        deleteButton.className = "action-btn btn-delete";
        deleteButton.addEventListener("click", function () {
            deleteProduct(product.id);
        });

        actionsCell.appendChild(editButton);
        actionsCell.appendChild(deleteButton);

        row.appendChild(nameCell);
        row.appendChild(categoryCell);
        row.appendChild(priceCell);
        row.appendChild(availableCell);
        row.appendChild(actionsCell);

        productTableBody.appendChild(row);
    }
}

// Diagrafi proiontos me epivevaiwsi kai energopoiisi anairesis
function deleteProduct(id) {
    const index = productStore.products.findIndex(p => p.id === id);
    if (index === -1) return;

    const confirmation = confirm("Είστε σίγουροι ότι θέλετε να διαγράψετε το προϊόν;");
    if (!confirmation) return;

    const deletedProduct = productStore.products[index];
    productStore.deleteProduct(id);

    lastDeletedProduct = deletedProduct;
    lastDeletedIndex = index;

    if (editingProductId === id) {
        productForm.reset();
        availableInput.checked = true;
        resetEditState();
    }

    applyFilters();
    showUndoBar(deletedProduct);
}

// Epanafwra diagrafmenou proiontos me to koumpi anairesis
undoDeleteBtn.addEventListener("click", function () {
    if (!lastDeletedProduct) return;
    productStore.restoreProduct(lastDeletedProduct, lastDeletedIndex);
    hideUndoBar();
    applyFilters();
});

dismissUndoBtn.addEventListener("click", hideUndoBar);

// Epeksergasia proiontos (fortwsi sti forma)
function editProduct(id) {
    const product = productStore.products.find(p => p.id === id);
    if (!product) return;

    productNameInput.value = product.name;
    categoryInput.value = product.category;
    priceInput.value = product.price;
    availableInput.checked = product.available;

    editingProductId = id;
    productSubmitBtn.textContent = "Αποθήκευση αλλαγών";
    cancelEditBtn.hidden = false;
    productNameInput.focus();
}

// Anazitisi, filtro katigorias kai taxinomisi mazi
function applyFilters() {
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    let result = productStore.products.filter(function (product) {
        const matchesSearch = product.name.toLowerCase().includes(searchText);
        const matchesCategory =
            selectedCategory === "all" || product.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    if (currentSortField === "name") {
        result.sort((a, b) =>
            isAscending
                ? a.name.localeCompare(b.name, "el")
                : b.name.localeCompare(a.name, "el")
        );
    } else if (currentSortField === "category") {
        result.sort((a, b) =>
            isAscending
                ? a.category.localeCompare(b.category, "el")
                : b.category.localeCompare(a.category, "el")
        );
    } else if (currentSortField === "price") {
        result.sort((a, b) => (isAscending ? a.price - b.price : b.price - a.price));
    } else if (currentSortField === "available") {
        result.sort((a, b) =>
            isAscending
                ? Number(a.available) - Number(b.available)
                : Number(b.available) - Number(a.available)
        );
    }

    renderProducts(result);
}

searchInput.addEventListener("input", applyFilters);
categoryFilter.addEventListener("change", applyFilters);

// Taxinomisi kai enimerwsi velwn stis kefalides
function handleSort(field) {
    if (currentSortField === field) {
        isAscending = !isAscending;
    } else {
        currentSortField = field;
        isAscending = true;
    }

    sortName.textContent = `Όνομα ${currentSortField === "name" ? (isAscending ? "▲" : "▼") : "↕"}`;
    sortCategory.textContent = `Κατηγορία ${currentSortField === "category" ? (isAscending ? "▲" : "▼") : "↕"}`;
    sortPrice.textContent = `Τιμή ${currentSortField === "price" ? (isAscending ? "▲" : "▼") : "↕"}`;
    sortAvailable.textContent = `Διαθεσιμότητα ${currentSortField === "available" ? (isAscending ? "▲" : "▼") : "↕"}`;

    applyFilters();
}

sortName.addEventListener("click", () => handleSort("name"));
sortCategory.addEventListener("click", () => handleSort("category"));
sortPrice.addEventListener("click", () => handleSort("price"));
sortAvailable.addEventListener("click", () => handleSort("available"));

// Eksagwgi proiontwn se arxeio JSON
exportJsonBtn.addEventListener("click", function () {
    if (productStore.products.length === 0) {
        showJsonStatus("Δεν υπάρχουν προϊόντα για εξαγωγή.", "warning");
        return;
    }

    const jsonText = JSON.stringify(productStore.products, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "products-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showJsonStatus(
        `Εξήχθησαν ${productStore.products.length} προϊόντα στο products-backup.json.`,
        "success"
    );
});

// Anoigma parathyrou epilogis arxeiou gia eisagwgi JSON
importJsonBtn.addEventListener("click", function () {
    importJsonInput.click();
});

// Eisagwgi kai epikyrwsi proiontwn apo arxeio JSON (me aporripsi diplotypwn)
importJsonInput.addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function () {
        let parsed;
        try {
            parsed = JSON.parse(reader.result);
        } catch (error) {
            showJsonStatus("Σφάλμα: Το αρχείο δεν περιέχει έγκυρο JSON.", "error");
            return;
        }

        if (!Array.isArray(parsed)) {
            showJsonStatus("Σφάλμα: Το JSON πρέπει να είναι πίνακας προϊόντων.", "error");
            return;
        }

        let addedCount = 0;
        let duplicateCount = 0;
        let invalidCount = 0;

        for (const item of parsed) {
            // Elegxos oti to antikeimeno exei swstous typous kai times
            if (item === null || typeof item !== "object") {
                invalidCount++;
                continue;
            }

            const hasValidName = typeof item.name === "string" && item.name.trim().length >= 2;
            const hasValidCategory = typeof item.category === "string" && VALID_CATEGORIES.includes(item.category);
            const rawPrice = item.price;
            const price = Number(rawPrice);
            const hasValidPrice =
                (typeof rawPrice === "number" || (typeof rawPrice === "string" && rawPrice.trim() !== "")) &&
                Number.isFinite(price) &&
                price >= 0.01;
            const hasValidAvailable = typeof item.available === "boolean";

            if (!hasValidName || !hasValidCategory || !hasValidPrice || !hasValidAvailable) {
                invalidCount++;
                continue;
            }

            const cleanName = item.name.trim();
            const normalizedName = cleanName.toLowerCase();

            // Elegxos diplotypou me vasi id i syndyasmo onoma + katigoria
            const hasSameId = typeof item.id === "number" && Number.isFinite(item.id) &&
                productStore.products.some(p => p.id === item.id);
            const hasSameNameAndCategory = productStore.products.some(
                p => p.name.trim().toLowerCase() === normalizedName && p.category === item.category
            );

            if (hasSameId || hasSameNameAndCategory) {
                duplicateCount++;
                continue;
            }

            // Dimiourgia monadikou arithmitikou id
            let newId = (typeof item.id === "number" && Number.isFinite(item.id))
                ? item.id
                : Date.now() + addedCount;

            while (productStore.products.some(p => p.id === newId)) {
                newId++;
            }

            productStore.products.push(
                new Product(cleanName, item.category, price, item.available, newId)
            );
            addedCount++;
        }

        if (addedCount > 0) {
            productStore.saveProducts();
            applyFilters();
        }

        const summary = `Εισαγωγή ολοκληρώθηκε: προστέθηκαν ${addedCount}, διπλότυπα ${duplicateCount}, άκυρα ${invalidCount}.`;
        const statusType = addedCount > 0
            ? (invalidCount === 0 ? "success" : "warning")
            : (invalidCount > 0 ? "error" : "warning");
        showJsonStatus(summary, statusType);
    };

    reader.onerror = function () {
        showJsonStatus("Σφάλμα κατά την ανάγνωση του αρχείου.", "error");
    };

    reader.readAsText(file, "UTF-8");

    // Katharismos input wste na mporei na ksanafortwthei to idio arxeio
    event.target.value = "";
});

// 4. Forma eggrafis pelati kai live validation

const userStore = new UserStore();

const registerForm = document.getElementById("registerForm");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const emailInput = document.getElementById("email");
const roleInput = document.getElementById("role");
const registerDateInput = document.getElementById("registerDate");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

const firstNameMessage = document.getElementById("firstNameMessage");
const lastNameMessage = document.getElementById("lastNameMessage");
const emailMessage = document.getElementById("emailMessage");
const roleMessage = document.getElementById("roleMessage");
const registerDateMessage = document.getElementById("registerDateMessage");
const passwordMessage = document.getElementById("passwordMessage");
const confirmPasswordMessage = document.getElementById("confirmPasswordMessage");

const ruleLength = document.getElementById("ruleLength");
const ruleLetter = document.getElementById("ruleLetter");
const ruleNumber = document.getElementById("ruleNumber");
const ruleSymbol = document.getElementById("ruleSymbol");

// Voithitiki synartisi gia enimerwsi katastasis pediou
function setValidationState(input, messageEl, errorMessage) {
    input.setCustomValidity(errorMessage);
    if (input.checkValidity()) {
        input.classList.add("input-valid");
        input.classList.remove("input-invalid");
        messageEl.textContent = "Έγκυρο";
        messageEl.className = "validation-message valid";
        return true;
    } else {
        input.classList.add("input-invalid");
        input.classList.remove("input-valid");
        messageEl.textContent = input.validationMessage;
        messageEl.className = "validation-message invalid";
        return false;
    }
}

// Symplirwsi simerinis hmerominias
function setCurrentDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    registerDateInput.value = `${year}-${month}-${day}`;
    setValidationState(registerDateInput, registerDateMessage, "");
}

setCurrentDate();

// Elegxos onomatos kai epwnymou (kefalaia ellinika xwris tonous)
function validateGreekName(input, messageElement) {
    const value = input.value;
    const greekNamePattern = /^[Α-Ω]+(?:[ \-][Α-Ω]+)*$/;

    if (value.trim() === "") {
        return setValidationState(input, messageElement, "Το πεδίο είναι υποχρεωτικό.");
    }
    if (!greekNamePattern.test(value)) {
        return setValidationState(
            input,
            messageElement,
            "Μόνο κεφαλαία ελληνικά χωρίς τόνους (επιτρέπεται κενό ή παύλα)."
        );
    }
    return setValidationState(input, messageElement, "");
}

firstNameInput.addEventListener("input", () =>
    validateGreekName(firstNameInput, firstNameMessage)
);
lastNameInput.addEventListener("input", () =>
    validateGreekName(lastNameInput, lastNameMessage)
);

// Elegxos email kai monadikotitas
function validateEmail() {
    const email = emailInput.value.trim();
    emailInput.setCustomValidity("");

    if (email === "") {
        return setValidationState(emailInput, emailMessage, "Το email είναι υποχρεωτικό.");
    }
    if (emailInput.validity.typeMismatch) {
        return setValidationState(emailInput, emailMessage, "Μη έγκυρη μορφή email.");
    }
    if (userStore.findUserByEmail(email)) {
        return setValidationState(emailInput, emailMessage, "Το email υπάρχει ήδη.");
    }
    return setValidationState(emailInput, emailMessage, "");
}

emailInput.addEventListener("input", validateEmail);

// Elegxos rolou kai hmerominias
function validateRole() {
    return setValidationState(
        roleInput,
        roleMessage,
        roleInput.value === "" ? "Επιλέξτε ρόλο." : ""
    );
}

function validateRegisterDate() {
    return setValidationState(
        registerDateInput,
        registerDateMessage,
        registerDateInput.value === "" ? "Επιλέξτε ημερομηνία εγγραφής." : ""
    );
}

roleInput.addEventListener("change", validateRole);
registerDateInput.addEventListener("change", validateRegisterDate);

// Enimerwsi optikwn kanonwn password
function updateRule(el, isValid, label) {
    el.textContent = `${isValid ? "✔" : "✘"} ${label}`;
    el.className = isValid ? "rule-valid" : "rule-invalid";
}

function validatePassword() {
    const password = passwordInput.value;

    const hasLength = password.length >= 8;
    const hasLetter = /[A-Za-zΑ-Ωα-ω]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*]/.test(password);

    updateRule(ruleLength, hasLength, "Τουλάχιστον 8 χαρακτήρες");
    updateRule(ruleLetter, hasLetter, "Τουλάχιστον ένα γράμμα");
    updateRule(ruleNumber, hasNumber, "Τουλάχιστον ένας αριθμός");
    updateRule(ruleSymbol, hasSymbol, "Τουλάχιστον ένα σύμβολο !@#$%^&*");

    const isPasswordValid = hasLength && hasLetter && hasNumber && hasSymbol;
    const result = setValidationState(
        passwordInput,
        passwordMessage,
        isPasswordValid ? "" : "Το password δεν πληροί όλους τους κανόνες."
    );

    if (confirmPasswordInput.value !== "") {
        validateConfirmPassword();
    }

    return result;
}

passwordInput.addEventListener("input", validatePassword);

// Elegxos epibebaiwshs password
function validateConfirmPassword() {
    if (confirmPasswordInput.value === "") {
        return setValidationState(
            confirmPasswordInput,
            confirmPasswordMessage,
            "Επιβεβαιώστε το password."
        );
    }
    if (confirmPasswordInput.value !== passwordInput.value) {
        return setValidationState(
            confirmPasswordInput,
            confirmPasswordMessage,
            "Τα passwords δεν ταιριάζουν."
        );
    }
    return setValidationState(confirmPasswordInput, confirmPasswordMessage, "");
}

confirmPasswordInput.addEventListener("input", validateConfirmPassword);

// Ypoboli formas eggrafis
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const isFirstNameOk = validateGreekName(firstNameInput, firstNameMessage);
    const isLastNameOk = validateGreekName(lastNameInput, lastNameMessage);
    const isEmailOk = validateEmail();
    const isRoleOk = validateRole();
    const isDateOk = validateRegisterDate();
    const isPasswordOk = validatePassword();
    const isConfirmOk = validateConfirmPassword();

    if (
        !isFirstNameOk ||
        !isLastNameOk ||
        !isEmailOk ||
        !isRoleOk ||
        !isDateOk ||
        !isPasswordOk ||
        !isConfirmOk ||
        !registerForm.checkValidity()
    ) {
        const firstInvalid = registerForm.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
    }

    const newUser = new User(
        firstNameInput.value.trim(),
        lastNameInput.value.trim(),
        emailInput.value.trim().toLowerCase(),
        roleInput.value,
        registerDateInput.value,
        passwordInput.value
    );

    userStore.addUser(newUser);
    alert("Η εγγραφή ολοκληρώθηκε επιτυχώς!");

    // Katharismos formas kai optikwn endeiksewn
    clearRegisterFormUi();
    logUsersToConsole();
});

// Ekkathariseis formas kai optikwn endeiksewn
function clearRegisterFormUi() {
    registerForm.reset();
    [
        firstNameInput, lastNameInput, emailInput, roleInput,
        registerDateInput, passwordInput, confirmPasswordInput
    ].forEach(el => {
        el.classList.remove("input-valid", "input-invalid");
        el.setCustomValidity("");
    });
    [
        firstNameMessage, lastNameMessage, emailMessage, roleMessage,
        registerDateMessage, passwordMessage, confirmPasswordMessage
    ].forEach(el => {
        el.textContent = "";
        el.className = "validation-message";
    });
    updateRule(ruleLength, false, "Τουλάχιστον 8 χαρακτήρες");
    updateRule(ruleLetter, false, "Τουλάχιστον ένα γράμμα");
    updateRule(ruleNumber, false, "Τουλάχιστον ένας αριθμός");
    updateRule(ruleSymbol, false, "Τουλάχιστον ένα σύμβολο !@#$%^&*");
    setCurrentDate();
}

// Oi xristes fainontai MONO sta Developer Tools (F12):
// Application -> Local Storage -> kleidi "users", i sto Console me console.table
function logUsersToConsole() {
    console.table(userStore.users);
}

// Arxiki emfanisi proiontwn kai statistikwn
logUsersToConsole();
applyFilters();