// 1. KLASEIS DEDOMENWN & APOTHIKEUSIS PROIONTWN

// Klasi proiontos
class Product {
    constructor(name, category, price, available, id = Date.now()) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.price = Number(price);
        this.available = Boolean(available);
    }
}

// Diaxeirisi proiontwn kai apothikeusi sto localStorage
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

    // Epeksergasia yparxontos proiontos
    updateProduct(id, updatedProduct) {
        const index = this.products.findIndex(product => product.id === id);
        if (index !== -1) {
            updatedProduct.id = id;
            this.products[index] = updatedProduct;
            this.saveProducts();
        }
    }

    // Apothikeusi tou pinaka proiontwn ws JSON sto localStorage
    saveProducts() {
        localStorage.setItem("products", JSON.stringify(this.products));
    }

    // Fortosi twn proiontwn apo to localStorage
    loadProducts() {
        const savedProducts = localStorage.getItem("products");
        if (savedProducts) {
            const parsed = JSON.parse(savedProducts);
            return parsed.map(
                p => new Product(p.name, p.category, p.price, p.available, p.id)
            );
        }
        return [];
    }
}

// 2. KLASEIS XRHSTWN & APOTHIKEUSIS STO LOCALSTORAGE

// Klasi xristi / pelati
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

// Diaxeirisi xristwn sto localStorage (kleidi "users")
class UserStore {
    constructor() {
        this.users = this.loadUsers();
    }

    // Prosthiki neou xristi
    addUser(user) {
        this.users.push(user);
        this.saveUsers();
    }

    // Anazitisi xristi me email (gia elegxo diplotypwn)
    findUserByEmail(email) {
        const cleanEmail = email.trim().toLowerCase();
        return this.users.find(u => u.email.toLowerCase() === cleanEmail);
    }

    // Enimerwsi stoixeiwn xristi
    updateUser(email, updatedData) {
        const index = this.users.findIndex(
            u => u.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (index !== -1) {
            this.users[index] = { ...this.users[index], ...updatedData };
            this.saveUsers();
        }
    }

    // Diagrafi xristi me vasi to email
    deleteUser(email) {
        const cleanEmail = email.trim().toLowerCase();
        this.users = this.users.filter(u => u.email.toLowerCase() !== cleanEmail);
        this.saveUsers();
    }

    // Apothikeusi xristwn ws JSON sto localStorage
    saveUsers() {
        localStorage.setItem("users", JSON.stringify(this.users));
    }

    // Fortosi xristwn apo to localStorage
    loadUsers() {
        const savedUsers = localStorage.getItem("users");
        if (savedUsers) {
            const parsed = JSON.parse(savedUsers);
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
        }
        return [];
    }
}

// 3. DIAXEIRISI KATALOGOU PROIONTWN (CRUD, KPIs, FILTRA, SORT)

// Stoixeia formas proiontwn
const productForm = document.getElementById("productForm");
const productNameInput = document.getElementById("productName");
const categoryInput = document.getElementById("category");
const priceInput = document.getElementById("price");
const availableInput = document.getElementById("available");
const productSubmitBtn = document.getElementById("productSubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// Stoixeia katalogou kai filtrwn
const productTableBody = document.getElementById("productTableBody");
const searchInput = document.getElementById("search");
const categoryFilter = document.getElementById("categoryFilter");
const noProductsMessage = document.getElementById("noProductsMessage");

// Kefalides taxinomisis
const sortName = document.getElementById("sortName");
const sortCategory = document.getElementById("sortCategory");
const sortPrice = document.getElementById("sortPrice");
const sortAvailable = document.getElementById("sortAvailable");

// Arxikopoiisi tou productStore
const productStore = new ProductStore();

// Metavlites gia edit kai taxinomisi
let editingProductId = null;
let currentSortField = null;
let isAscending = true;

// Ypologismos kai enimerwsi twn 4 kartwn statistikwn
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

// Ypoboli formas proiontos (prosthiki i apothikeusi allagwn)
productForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = productNameInput.value.trim();
    const category = categoryInput.value;
    const price = Number(priceInput.value);
    const available = availableInput.checked;

    // Elegxos oti to onoma den exei mono kena
    if (name.length < 2) {
        alert("Το όνομα προϊόντος πρέπει να έχει τουλάχιστον 2 χαρακτήρες.");
        productNameInput.focus();
        return;
    }

    const product = new Product(name, category, price, available);

    if (editingProductId === null) {
        // Neo proion
        productStore.addProduct(product);
    } else {
        // Epeksergasia yparxontos proiontos
        productStore.updateProduct(editingProductId, product);
        resetEditState();
    }

    productForm.reset();
    availableInput.checked = true;
    applyFilters();
});

// Epanafora tis formas apo katastasi edit
function resetEditState() {
    editingProductId = null;
    productSubmitBtn.textContent = "Προσθήκη προϊόντος";
    cancelEditBtn.hidden = true;
}

// Koumpi akyrwsis epeksergasias
cancelEditBtn.addEventListener("click", function () {
    productForm.reset();
    availableInput.checked = true;
    resetEditState();
});

// Emfanisi proiontwn ston pinaka
function renderProducts(productsToDisplay) {
    updateStats();
    productTableBody.innerHTML = "";

    // Den yparxoun proionta pros emfanisi
    if (productsToDisplay.length === 0) {
        noProductsMessage.hidden = false;
        return;
    }

    noProductsMessage.hidden = true;

    // Dimiourgia grammis gia kathe proion
    for (const product of productsToDisplay) {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = product.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = product.category;

        const priceCell = document.createElement("td");
        priceCell.textContent = product.price.toFixed(2) + " €";

        // Xrwmatisto badge diathesimotitas
        const availableCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = product.available
            ? "badge badge-available"
            : "badge badge-unavailable";
        badge.textContent = product.available ? "Διαθέσιμο" : "Εξαντλημένο";
        availableCell.appendChild(badge);

        // Koumpia energeiwn (Edit & Delete)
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

// Diagrafi proiontos meta apo epivevaiwsi
function deleteProduct(id) {
    const confirmation = confirm("Είστε σίγουροι ότι θέλετε να διαγράψετε το προϊόν;");
    if (!confirmation) return;

    productStore.deleteProduct(id);
    if (editingProductId === id) {
        productForm.reset();
        resetEditState();
    }
    applyFilters();
}

// Fortosi stoixeiwn proiontos sti forma gia edit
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

// Sundyasmeni ektelesi anazitisis, filtrou kai taxinomisis
function applyFilters() {
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    // Filtrarisma me onoma kai katigoria
    let result = productStore.products.filter(function (product) {
        const matchesSearch = product.name.toLowerCase().includes(searchText);
        const matchesCategory =
            selectedCategory === "all" || product.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    // Taxinomisi me vasi tin energopoiimeni stili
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

// Live anazitisi kai allagi filtrou katigorias
searchInput.addEventListener("input", applyFilters);
categoryFilter.addEventListener("change", applyFilters);

// Allagi taxinomisis kai enimerwsi velwn stis kefalides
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

// 4. FORMA EGGRAFIS PELATI & LIVE VALIDATION

const userStore = new UserStore();

// Stoixeia formas eggrafis
const registerForm = document.getElementById("registerForm");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const emailInput = document.getElementById("email");
const roleInput = document.getElementById("role");
const registerDateInput = document.getElementById("registerDate");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

// Stoixeia minimatwn egkyrotitas
const firstNameMessage = document.getElementById("firstNameMessage");
const lastNameMessage = document.getElementById("lastNameMessage");
const emailMessage = document.getElementById("emailMessage");
const roleMessage = document.getElementById("roleMessage");
const registerDateMessage = document.getElementById("registerDateMessage");
const passwordMessage = document.getElementById("passwordMessage");
const confirmPasswordMessage = document.getElementById("confirmPasswordMessage");

// Stoixeia kanonwn password
const ruleLength = document.getElementById("ruleLength");
const ruleLetter = document.getElementById("ruleLetter");
const ruleNumber = document.getElementById("ruleNumber");
const ruleSymbol = document.getElementById("ruleSymbol");

// Voithitiki synartisi gia Constraint Validation API (setCustomValidity & checkValidity)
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

// Prosymplirwsi simerinis imerominias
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
    const greekNamePattern = /^[Α-Ω]+(?:[ -][Α-Ω]+)*$/;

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

// Live elegxos onomatos kai epwnymou
firstNameInput.addEventListener("input", () =>
    validateGreekName(firstNameInput, firstNameMessage)
);
lastNameInput.addEventListener("input", () =>
    validateGreekName(lastNameInput, lastNameMessage)
);

// Elegxos morfis email kai monadikotitas sto UserStore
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

// Elegxos epilogis rolou
function validateRole() {
    return setValidationState(
        roleInput,
        roleMessage,
        roleInput.value === "" ? "Επιλέξτε ρόλο." : ""
    );
}

// Elegxos imerominias eggrafis
function validateRegisterDate() {
    return setValidationState(
        registerDateInput,
        registerDateMessage,
        registerDateInput.value === "" ? "Επιλέξτε ημερομηνία εγγραφής." : ""
    );
}

roleInput.addEventListener("change", validateRole);
registerDateInput.addEventListener("change", validateRegisterDate);

// Enimerwsi optikis endeixis gia kathe kanona tou password
function updateRule(el, isValid, label) {
    el.textContent = `${isValid ? "✔" : "✘"} ${label}`;
    el.className = isValid ? "rule-valid" : "rule-invalid";
}

// Elegxos polyplokotitas password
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

    // Epanelenxos epivevaiwsis an exei idi symplirwthei
    if (confirmPasswordInput.value !== "") {
        validateConfirmPassword();
    }

    return result;
}

passwordInput.addEventListener("input", validatePassword);

// Elegxos epivevaiwsis password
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

// Ypoboli formas eggrafis pelati
registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const isFirstNameOk = validateGreekName(firstNameInput, firstNameMessage);
    const isLastNameOk = validateGreekName(lastNameInput, lastNameMessage);
    const isEmailOk = validateEmail();
    const isRoleOk = validateRole();
    const isDateOk = validateRegisterDate();
    const isPasswordOk = validatePassword();
    const isConfirmOk = validateConfirmPassword();

    // Elegxos olwn twn pediwn prin tin apothikeusi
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
        registerForm.reportValidity();
        return;
    }

    // Dimiourgia kai apothikeusi neou xristi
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
    registerForm.reset();
    [
        firstNameInput,
        lastNameInput,
        emailInput,
        roleInput,
        registerDateInput,
        passwordInput,
        confirmPasswordInput
    ].forEach(el => {
        el.classList.remove("input-valid", "input-invalid");
        el.setCustomValidity("");
    });

    [
        firstNameMessage,
        lastNameMessage,
        emailMessage,
        roleMessage,
        registerDateMessage,
        passwordMessage,
        confirmPasswordMessage
    ].forEach(el => {
        el.textContent = "";
        el.className = "validation-message";
    });

    updateRule(ruleLength, false, "Τουλάχιστον 8 χαρακτήρες");
    updateRule(ruleLetter, false, "Τουλάχιστον ένα γράμμα");
    updateRule(ruleNumber, false, "Τουλάχιστον ένας αριθμός");
    updateRule(ruleSymbol, false, "Τουλάχιστον ένα σύμβολο !@#$%^&*");

    setCurrentDate();
});

// Arxiki emfanisi proiontwn kai statistikwn
applyFilters();