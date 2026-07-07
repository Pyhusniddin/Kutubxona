/* =============================================
   SmartKutubxona — script.js
   Full interactive library management system
   ============================================= */

'use strict';

// ============ DATA STORE ============
let DB = {
    books: [],
    students: [],
    users: [],
    history: [],
    nextBookId: 1,
    nextStudentId: 1,
    nextHistoryId: 1,
    settings: {
        libName: "SmartKutubxona",
        libAddress: 'Toshkent shahar, Yunusobod tumani',
        libPhone: '+998 71 123 45 67',
        loanDays: 15,
        adminName: 'Administrator',
        adminEmail: 'admin@smartkutubxona.uz',
    }
};

let currentUser = null;

// ============ RUXSATLAR TEKSHIRISH ============
function hasPermission(action) {
    if (!currentUser) return false;

    if (currentUser.role === 'admin') return true;

    if (currentUser.role === 'librarian') {
        const permissions = currentUser.permissions || {};
        return permissions[action] === true;
    }

    return false;
}

// ============ VALIDATION HELPERS ============

function formatFullName(value) {
    if (!value) return '';

    let words = value.trim().split(/\s+/);

    let formattedWords = words.map(word => {
        if (word.length === 0) return '';
        const lowerWord = word.toLowerCase();
        if (lowerWord === "o'g'li") return "o'g'li";
        if (lowerWord === "qizi") return "qizi";
        if (lowerWord === "va") return "va";
        if (lowerWord === "ibn") return "ibn";
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });

    return formattedWords.join(' ');
}

function capitalizeName(value) {
    return formatFullName(value);
}

function formatUzPhone(value) {
    let digits = (value || '').replace(/\D/g, '');
    if (digits.startsWith('998')) digits = digits.slice(3);
    digits = digits.slice(0, 9);

    let formatted = '+998';
    if (digits.length > 0) formatted += ' ' + digits.slice(0, 2);
    if (digits.length > 2) formatted += ' ' + digits.slice(2, 5);
    if (digits.length > 5) formatted += ' ' + digits.slice(5, 7);
    if (digits.length > 7) formatted += ' ' + digits.slice(7, 9);
    return formatted;
}

function validateStrongPassword(pass) {
    pass = pass || '';
    if (pass.length < 8) {
        return { valid: false, message: "Parol kamida 8 ta belgidan iborat bo'lishi kerak!" };
    }
    if (!/[a-zA-Z]/.test(pass)) {
        return { valid: false, message: "Parolda kamida bitta harf bo'lishi kerak!" };
    }
    if (!/[0-9]/.test(pass)) {
        return { valid: false, message: "Parolda kamida bitta raqam bo'lishi kerak!" };
    }
    if (!/[^a-zA-Z0-9]/.test(pass)) {
        return { valid: false, message: "Parolda kamida bitta maxsus belgi (!@#$% va h.k.) bo'lishi kerak!" };
    }
    return { valid: true, message: '' };
}

function validateDateInput(input, min, max) {
    let val = input.value;
    val = val.replace(/\D/g, '');

    if (input.id === 'regYear' && val.length > 4) {
        val = val.slice(0, 4);
    }
    if (input.id === 'regDay' && val.length > 2) {
        val = val.slice(0, 2);
    }
    if (input.id === 'regMonth' && val.length > 2) {
        val = val.slice(0, 2);
    }

    input.value = val;

    if (val) {
        const num = parseInt(val);
        if (num < min || num > max) {
            input.style.borderColor = 'var(--danger)';
        } else {
            input.style.borderColor = 'var(--success)';
        }
    } else {
        input.style.borderColor = 'var(--border)';
    }
}

function validateBirthDate(day, month, year) {
    const d = parseInt(day);
    const m = parseInt(month);
    const y = parseInt(year);

    if (!day || !month || !year) {
        return { valid: false, message: "Tug'ilgan sananing barcha qismlarini to'ldiring!" };
    }

    if (isNaN(y) || y < 1900 || y > 2026) {
        return { valid: false, message: "Yil 1900-2026 oralig'ida bo'lishi kerak!" };
    }
    if (year.length !== 4) {
        return { valid: false, message: "Yil 4 xonali bo'lishi kerak! (masalan: 2005)" };
    }

    if (isNaN(m) || m < 1 || m > 12) {
        return { valid: false, message: "Oy 1-12 oralig'ida bo'lishi kerak!" };
    }
    if (month.length > 2) {
        return { valid: false, message: "Oy 2 xonali bo'lishi kerak! (masalan: 01, 12)" };
    }

    if (isNaN(d) || d < 1 || d > 31) {
        return { valid: false, message: "Kun 1-31 oralig'ida bo'lishi kerak!" };
    }
    if (day.length > 2) {
        return { valid: false, message: "Kun 2 xonali bo'lishi kerak! (masalan: 01, 31)" };
    }

    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const isLeapYear = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
    if (isLeapYear) daysInMonth[1] = 29;

    if (d > daysInMonth[m - 1]) {
        return { valid: false, message: `Bu oyda ${daysInMonth[m - 1]} kun bor!` };
    }

    return { valid: true, message: '' };
}

function initFieldFormatters() {
    document.addEventListener('input', (e) => {
        const el = e.target;
        if (!el || !el.classList) return;

        if (el.classList.contains('capitalize-name')) {
            const pos = el.selectionStart;
            const before = el.value;
            el.value = formatFullName(el.value);
            if (el.value.length === before.length && pos !== null) {
                el.setSelectionRange(pos, pos);
            }
        }

        if (el.classList.contains('phone-uz')) {
            el.value = formatUzPhone(el.value);
            el.setSelectionRange(el.value.length, el.value.length);
        }
    });

    document.addEventListener('focus', (e) => {
        const el = e.target;
        if (el && el.classList && el.classList.contains('phone-uz') && !el.value) {
            el.value = '+998 ';
        }
    }, true);
}

// ============ STUDENT ID GENERATOR ============
function generateStudentId() {
    const year = new Date().getFullYear();
    const count = DB.students.length + 1;
    const padded = String(count).padStart(3, '0');
    return `ID-${year}-${padded}`;
}

// ============ LOAD / SAVE DB ============
function loadDB() {
    try {
        const saved = localStorage.getItem('smartkutubxona_db_v2');
        if (saved) DB = JSON.parse(saved);
    } catch (e) { }

    if (!DB.users) DB.users = [];

    if (!DB.users.find(u => u.username === 'admin')) {
        DB.users.push({
            username: 'admin',
            password: '123',
            role: 'admin',
            name: 'Administrator',
            permissions: {}
        });
    }
    if (!DB.users.find(u => u.username === 'lib')) {
        DB.users.push({
            username: 'lib',
            password: '123',
            role: 'librarian',
            name: 'Kutubxonachi',
            permissions: {
                'view_books': true,
                'add_books': true,
                'edit_books': true,
                'delete_books': true,
                'view_students': true,
                'add_students': true,
                'edit_students': true,
                'delete_students': true,
                'view_history': false,
                'manage_staff': false,
                'manage_settings': false,
                'view_dashboard': false
            }
        });
    }

    if (DB.students) {
        DB.students.forEach(s => {
            if (!s.studentId) {
                s.studentId = generateStudentId();
            }
        });
    }

    if (DB.history) {
        DB.history.forEach(h => {
            if (h.action === 'olish' && h.student && h.student.includes("qo'shildi")) {
                h.action = "qo'shish";
            }
        });
    }

    if (!DB.notifications) {
        DB.notifications = [];
    }
}

function saveDB() {
    try {
        localStorage.setItem('smartkutubxona_db_v2', JSON.stringify(DB));
    } catch (e) { }
}

// ============ NAVIGATION ============
let currentPage = 'bosh-sahifa';

function navigateTo(pageId) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const section = document.getElementById(pageId);
    if (section) section.classList.add('active');

    const navItem = document.querySelector(`.nav-item[data-target="${pageId}"]`);
    if (navItem) navItem.classList.add('active');

    currentPage = pageId;
    closeMobileSidebar();

    if (pageId === 'kitoblar-fondi') renderBooks();
    if (pageId === 'oquvchilar') renderStudents();
    if (pageId === 'tarix') renderHistory();
    if (pageId === 'bosh-sahifa') renderRecentActivity();
    if (pageId === 'sozlamalar') loadSettingsPage();
    if (pageId === 'hodimlar') renderStaff();
}

// ============ SIDEBAR ============
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('mobile-open');
    overlay.classList.toggle('active');
}

function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebarOverlay').classList.remove('active');
}

// ============ MODALS ============
function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
        el.classList.add('open');
        document.body.style.overflow = 'hidden';
        if (id === 'scannerModal') {
            startCameraScanner();
        }
    }
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
        el.classList.remove('open');
        document.body.style.overflow = '';
        if (id === 'scannerModal') {
            stopCameraScanner();
        }
    }
}

document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) {
        const openedOverlay = document.querySelector('.modal-overlay.open');
        if (openedOverlay && openedOverlay.id === 'scannerModal') {
            stopCameraScanner();
        }
        e.target.classList.remove('open');
        document.body.style.overflow = '';
    }
});

// ============ TOAST ============
function toast(message, type = 'info') {
    const existing = document.querySelectorAll('.toast');
    existing.forEach(t => t.remove());

    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} toast-icon"></i><span>${message}</span>`;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(16px)'; t.style.transition = '0.3s'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ============ DATE ============
function setCurrentDate() {
    const el = document.getElementById('currentDate');
    if (!el) return;
    const now = new Date();
    const days = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
    const months = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    el.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

// ============ COUNTER ANIMATION ============
function animateCounters() {
    document.querySelectorAll('.counter').forEach(counter => {
        const target = parseInt(counter.getAttribute('data-target')) || 0;
        let start = 0;
        const duration = 1200;
        const step = target / (duration / 16);
        const tick = () => {
            start = Math.min(start + step, target);
            counter.textContent = Math.ceil(start).toLocaleString('uz-UZ');
            if (start < target) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

// =============================================
// STATISTIKA MA'LUMOTLARINI YANGILASH - TUZATILGAN
// =============================================
function updateDashboardStats() {
    // 1. Umumiy kitoblar soni
    const totalBooks = DB.books.length;
    const totalBooksEl = document.querySelector('.stat-card[data-color="purple"] .counter');
    if (totalBooksEl) {
        totalBooksEl.textContent = totalBooks;
        totalBooksEl.setAttribute('data-target', totalBooks);
    }

    // 2. Berilgan kitoblar soni
    const borrowedBooks = DB.books.filter(b => b.status === 'berilgan').length;
    const borrowedBooksEl = document.querySelector('.stat-card[data-color="green"] .counter');
    if (borrowedBooksEl) {
        borrowedBooksEl.textContent = borrowedBooks;
        borrowedBooksEl.setAttribute('data-target', borrowedBooks);
    }

    // 3. Faol o'quvchilar soni
    const activeStudents = DB.students.filter(s => s.status === 'faol').length;
    const activeStudentsEl = document.querySelector('.stat-card[data-color="blue"] .counter');
    if (activeStudentsEl) {
        activeStudentsEl.textContent = activeStudents;
        activeStudentsEl.setAttribute('data-target', activeStudents);
    }

    // 4. Skanerlanganlar soni (bugun)
    const today = new Date().toDateString();
    const scannedToday = DB.history.filter(h => {
        try {
            const parts = h.date.split(',');
            if (parts.length === 2) {
                const dateParts = parts[0].trim().split('-');
                if (dateParts.length === 2) {
                    const day = parseInt(dateParts[0]);
                    const month = parseInt(dateParts[1]) - 1;
                    const year = new Date().getFullYear();
                    const hDate = new Date(year, month, day);
                    return hDate.toDateString() === today;
                }
            }
            return false;
        } catch (e) {
            return false;
        }
    }).length;
    const scannedTodayEl = document.querySelector('.stat-card[data-color="orange"] .counter');
    if (scannedTodayEl) {
        scannedTodayEl.textContent = scannedToday;
        scannedTodayEl.setAttribute('data-target', scannedToday);
    }
}

// Alohida counter animatsiyasi
function animateCounterElement(el) {
    if (!el) return;
    const target = parseInt(el.getAttribute('data-target')) || 0;
    let current = 0;
    const duration = 800;
    const step = target / (duration / 16);

    if (el._animationId) {
        cancelAnimationFrame(el._animationId);
    }

    const tick = () => {
        current = Math.min(current + step, target);
        el.textContent = Math.ceil(current).toLocaleString('uz-UZ');
        if (current < target) {
            el._animationId = requestAnimationFrame(tick);
        } else {
            el._animationId = null;
        }
    };
    el._animationId = requestAnimationFrame(tick);
}

// ============ RENDER BOOKS ============
function renderBooks(filter = '') {
    const tbody = document.getElementById('booksTableBody');
    if (!tbody) return;

    if (!hasPermission('view_books')) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-3)">
            <i class="fa-solid fa-lock" style="font-size:24px;display:block;margin-bottom:12px;"></i>
            Sizda kitoblarni ko'rish uchun ruxsat yo'q! Admin bilan bog'lanishingiz kerak.
        </td></tr>`;
        document.getElementById('booksCount').textContent = 'Jami: 0 ta kitob';
        updateDashboardStats();
        return;
    }

    const statusFilter = document.getElementById('bookStatusFilter')?.value || '';
    const search = filter || document.getElementById('bookSearch')?.value.toLowerCase() || '';

    const filtered = DB.books.filter(b => {
        const matchSearch = !search || b.title.toLowerCase().includes(search) || b.author.toLowerCase().includes(search) || b.isbn.includes(search);
        const matchStatus = !statusFilter || b.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const statusMap = { mavjud: 'mavjud', berilgan: 'berilgan', tamirda: 'tamirda' };
    const statusLabel = { mavjud: 'Mavjud', berilgan: 'Berilgan', tamirda: "Ta'mirda" };

    const canEdit = hasPermission('edit_books');
    const canDelete = hasPermission('delete_books');
    const canViewPDF = hasPermission('view_books');

    tbody.innerHTML = filtered.map(b => `
        <tr>
            <td><code style="font-size:12px;color:var(--text-3)">${b.isbn || '—'}</code></td>
            <td><strong>${b.title}${b.pdfId ? '<span class="digital-badge"><i class="fa-solid fa-file-pdf"></i> PDF</span>' : ''}${b.wordId ? '<span class="digital-badge" style="background:rgba(43,87,154,0.15);color:#2b579a;border-color:rgba(43,87,154,0.25)"><i class="fa-solid fa-file-word"></i> DOCX</span>' : ''}</strong></td>
            <td>${b.author}</td>
            <td><span style="font-size:12px">${b.shelf || '—'}</span></td>
            <td><span class="badge-status ${statusMap[b.status] || b.status}">${statusLabel[b.status] || b.status}</span></td>
            <td>
                <div class="action-btns">
                    ${canViewPDF && b.pdfId ? `<button class="btn-icon" style="color:#38bdf8;border-color:rgba(56,189,248,0.4)" onclick="openPDFReader('${b.pdfId}', '${b.title.replace(/'/g, "\\'")}')" title="PDF O'qish"><i class="fa-solid fa-book-open"></i></button>` : ''}
                    ${canViewPDF && b.wordId ? `<button class="btn-icon" style="color:#2b579a;border-color:rgba(43,87,154,0.4)" onclick="openWordReader('${b.wordId}', '${b.title.replace(/'/g, "\\'")}')" title="Word O'qish"><i class="fa-solid fa-file-word"></i></button>` : ''}
                    ${canEdit ? `<button class="btn-icon edit" onclick="editBook(${b.id})" title="Tahrirlash"><i class="fa-solid fa-pen"></i></button>` : ''}
                    ${canDelete ? `<button class="btn-icon delete" onclick="confirmDeleteBook(${b.id})" title="O'chirish"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
            </td>
        </tr>
    `).join('') || `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-3)">Kitob topilmadi</td></tr>`;

    document.getElementById('booksCount').textContent = `Jami: ${filtered.length} ta kitob`;
    updateDashboardStats();
}

function filterBooks() { renderBooks(); }

function editBook(id) {
    if (!hasPermission('edit_books')) {
        toast("Sizda kitobni tahrirlash uchun ruxsat yo'q!", 'error');
        return;
    }
    const book = DB.books.find(b => b.id === id);
    if (!book) return;
    document.getElementById('editBookId').value = book.id;
    document.getElementById('editBookTitle').value = book.title;
    document.getElementById('editBookAuthor').value = book.author;
    document.getElementById('editBookISBN').value = book.isbn || '';
    document.getElementById('editBookShelf').value = book.shelf || '';
    document.getElementById('editBookStatus').value = book.status;
    openModal('editBookModal');
}

function confirmDeleteBook(id) {
    if (!hasPermission('delete_books')) {
        toast("Sizda kitobni o'chirish uchun ruxsat yo'q!", 'error');
        return;
    }
    const book = DB.books.find(b => b.id === id);
    if (!book) return;
    document.getElementById('confirmMessage').textContent = `"${book.title}" kitobini o'chirmoqchimisiz?`;
    document.getElementById('confirmOkBtn').onclick = async () => {
        if (book.pdfId) {
            try {
                await deletePDFFromIDB(book.pdfId);
            } catch (e) { console.log("Failed to delete PDF from IndexedDB:", e); }
        }
        DB.books = DB.books.filter(b => b.id !== id);
        saveDB();
        closeModal('confirmModal');
        renderBooks();
        renderRecentActivity();
        toast('Kitob o\'chirildi', 'success');
        updateDashboardStats();
    };
    openModal('confirmModal');
}

// ============ DOM CONTENT LOADED ============
document.addEventListener('DOMContentLoaded', () => {
    loadDB();
    initApp();
    initFieldFormatters();

    const urlParams = new URLSearchParams(window.location.search);
    const pdfId = urlParams.get('pdfId');
    if (pdfId) {
        const title = urlParams.get('title') || 'QR Hujjat';
        const author = urlParams.get('author') || 'Nomalum';
        const isbn = urlParams.get('isbn') || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;
        const shelf = urlParams.get('shelf') || 'Javon-1';

        let exists = DB.books.find(b => b.pdfId === pdfId || b.isbn === isbn);
        if (!exists) {
            exists = {
                id: DB.nextBookId++,
                title: title,
                author: author,
                isbn: isbn,
                shelf: shelf,
                status: 'mavjud',
                pdfId: pdfId
            };
            DB.books.unshift(exists);
            saveDB();
        }

        setTimeout(() => {
            document.body.classList.add('kiosk-mode');
            if (window.openPDFReader) {
                window.openPDFReader(pdfId, title);
            }
        }, 1200);
    }

    const wordId = urlParams.get('wordId');
    if (wordId) {
        const title = urlParams.get('title') || 'QR Word Hujjat';
        const author = urlParams.get('author') || 'Nomalum';
        const isbn = urlParams.get('isbn') || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;
        const shelf = urlParams.get('shelf') || 'Javon-3';

        let exists = DB.books.find(b => b.wordId === wordId || b.isbn === isbn);
        if (!exists) {
            exists = {
                id: DB.nextBookId++,
                title: title,
                author: author,
                isbn: isbn,
                shelf: shelf,
                status: 'mavjud',
                wordId: wordId
            };
            DB.books.unshift(exists);
            saveDB();
        }

        setTimeout(() => {
            document.body.classList.add('kiosk-mode');
            if (window.openWordReader) {
                window.openWordReader(wordId, title);
            }
        }, 1200);
    }
});

function initApp() {
    setCurrentDate();
    setTimeout(animateCounters, 400);
    renderNotifications();
    checkDeadlines();

    const adminNameEl = document.getElementById('adminNameDisplay');
    const dashName = document.getElementById('dashGreetName');
    if (adminNameEl) adminNameEl.textContent = DB.settings.adminName || 'Administrator';
    if (dashName) dashName.textContent = DB.settings.adminName || 'Administrator';
    renderBanner();

    document.querySelectorAll('.nav-item[data-target]').forEach(item => {
        const target = item.getAttribute('data-target');
        if (target === 'bosh-sahifa' && !hasPermission('view_dashboard')) {
            item.style.display = 'none';
        }
        if (target === 'tarix' && !hasPermission('view_history')) {
            item.style.display = 'none';
        }
        if (target === 'hodimlar' && !hasPermission('manage_staff')) {
            item.style.display = 'none';
        }
        if (target === 'sozlamalar' && !hasPermission('manage_settings')) {
            item.style.display = 'none';
        }

        item.addEventListener('click', e => {
            e.preventDefault();
            navigateTo(item.getAttribute('data-target'));
        });
    });

    const sidebarScanBtn = document.getElementById('openScannerSidebar');
    if (sidebarScanBtn) sidebarScanBtn.addEventListener('click', e => { e.preventDefault(); openModal('scannerModal'); closeMobileSidebar(); });

    const openScannerBtn = document.getElementById('openScannerBtn');
    if (openScannerBtn) openScannerBtn.addEventListener('click', () => openModal('scannerModal'));

    const qrImageFileInput = document.getElementById('qrImageFileInput');
    if (qrImageFileInput) {
        qrImageFileInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                toast("QR-kod rasmi tahlil qilinmoqda...", "info");
                const file = e.target.files[0];
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        ctx.drawImage(img, 0, 0, img.width, img.height);
                        const imageData = ctx.getImageData(0, 0, img.width, img.height);

                        if (typeof jsQR !== 'undefined') {
                            const code = jsQR(imageData.data, imageData.width, imageData.height);
                            if (code) {
                                stopCameraScanner();
                                handleScannedQRData(code.data);
                            } else {
                                toast("Rasm ichidan QR-kod topilmadi! Iltimos, aniqroq rasm yuklang.", "error");
                            }
                        } else {
                            toast("Tizimli QR o'quvchi yuklanmagan!", "error");
                        }
                        qrImageFileInput.value = '';
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    const hamBtn = document.getElementById('hamburgerBtn');
    if (hamBtn) hamBtn.addEventListener('click', toggleSidebar);

    const overlay = document.getElementById('sidebarOverlay');
    if (overlay) overlay.addEventListener('click', closeMobileSidebar);

    const notifBtn = document.getElementById('notifBtn');
    const notifPanel = document.getElementById('notifPanel');
    if (notifBtn && notifPanel) {
        notifBtn.addEventListener('click', e => { e.stopPropagation(); notifPanel.classList.toggle('show'); });
        document.addEventListener('click', e => { if (!notifPanel.contains(e.target) && e.target !== notifBtn) notifPanel.classList.remove('show'); });
    }

    const clearNotifsBtn = document.getElementById('clearNotifs');
    if (clearNotifsBtn) clearNotifsBtn.addEventListener('click', () => {
        clearNotifications();
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => { toast("Tizimdan chiqildi. Sog' bo'ling!", 'info'); });

    // Add Book Form
    const addBookForm = document.getElementById('addBookForm');
    if (addBookForm) addBookForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!hasPermission('add_books')) {
            toast("Sizda kitob qo'shish uchun ruxsat yo'q!", 'error');
            return;
        }
        const fd = new FormData(addBookForm);
        const newBook = {
            id: DB.nextBookId++,
            isbn: fd.get('isbn') || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`,
            title: fd.get('title'),
            author: fd.get('author'),
            shelf: fd.get('shelf') || '—',
            status: fd.get('status') || 'mavjud'
        };
        DB.books.unshift(newBook);
        addHistoryEntry('qo\'shish', newBook.title, 'Yangi qo\'shildi');
        saveDB();
        closeModal('addBookModal');
        addBookForm.reset();
        renderBooks();
        renderRecentActivity();
        toast(`"${newBook.title}" qo'shildi!`, 'success');
        updateDashboardStats();
    });

    // Edit Book Form
    const editBookForm = document.getElementById('editBookForm');
    if (editBookForm) editBookForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!hasPermission('edit_books')) {
            toast("Sizda kitobni tahrirlash uchun ruxsat yo'q!", 'error');
            return;
        }
        const fd = new FormData(editBookForm);
        const id = parseInt(fd.get('id'));
        const idx = DB.books.findIndex(b => b.id === id);
        if (idx !== -1) {
            DB.books[idx] = { ...DB.books[idx], title: fd.get('title'), author: fd.get('author'), isbn: fd.get('isbn'), shelf: fd.get('shelf'), status: fd.get('status') };
            saveDB();
            closeModal('editBookModal');
            renderBooks();
            toast('Kitob yangilandi!', 'success');
            updateDashboardStats();
        }
    });

    // Add Student Form
    const addStudentForm = document.getElementById('addStudentForm');
    if (addStudentForm) addStudentForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!hasPermission('add_students')) {
            toast("Sizda o'quvchi qo'shish uchun ruxsat yo'q!", 'error');
            return;
        }
        const fd = new FormData(addStudentForm);
        const passCheck = validateStrongPassword(fd.get('password'));
        if (!passCheck.valid) { toast(passCheck.message, 'error'); return; }

        const fullName = formatFullName(fd.get('name'));

        const newStudent = {
            id: DB.nextStudentId++,
            name: fullName,
            studentId: generateStudentId(),
            phone: fd.get('phone') || '—',
            books: 0,
            status: fd.get('status') || 'faol',
            password: fd.get('password') || '123'
        };
        DB.students.unshift(newStudent);
        saveDB();
        addNotification('info', `Yangi o'quvchi ro'yxatdan o'tdi: ${newStudent.name}`);
        closeModal('addStudentModal');
        addStudentForm.reset();
        renderStudents();
        toast(`"${newStudent.name}" ro'yxatga qo'shildi! Login: ${newStudent.studentId}`, 'success');
        updateDashboardStats();
    });

    // Edit Student Form
    const editStudentForm = document.getElementById('editStudentForm');
    if (editStudentForm) editStudentForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!hasPermission('edit_students')) {
            toast("Sizda o'quvchini tahrirlash uchun ruxsat yo'q!", 'error');
            return;
        }
        const fd = new FormData(editStudentForm);
        const id = parseInt(fd.get('id'));
        const idx = DB.students.findIndex(s => s.id === id);
        if (idx !== -1) {
            if (fd.get('password')) {
                const passCheck = validateStrongPassword(fd.get('password'));
                if (!passCheck.valid) { toast(passCheck.message, 'error'); return; }
            }
            let updatedStudent = {
                ...DB.students[idx],
                name: formatFullName(fd.get('name')),
                phone: fd.get('phone'),
                status: fd.get('status')
            };
            if (fd.get('password')) {
                updatedStudent.password = fd.get('password');
            }
            DB.students[idx] = updatedStudent;
            saveDB();
            closeModal('editStudentModal');
            renderStudents();
            toast("O'quvchi yangilandi!", 'success');
            updateDashboardStats();
        }
    });

    // Add Staff Form
    const addStaffForm = document.getElementById('addStaffForm');
    if (addStaffForm) addStaffForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!hasPermission('manage_staff')) {
            toast("Sizda hodim qo'shish uchun ruxsat yo'q!", 'error');
            return;
        }
        const fd = new FormData(addStaffForm);
        const name = fd.get('name');
        const role = fd.get('role');
        const phone = fd.get('phone') || '—';

        const { username, password } = generateStaffCredentials(name);

        let permissions = {
            'view_books': true,
            'add_books': true,
            'edit_books': true,
            'delete_books': true,
            'view_students': true,
            'add_students': true,
            'edit_students': true,
            'delete_students': true,
            'view_history': false,
            'manage_staff': false,
            'manage_settings': false,
            'view_dashboard': false
        };

        if (role === 'admin') {
            permissions = {
                'view_books': true,
                'add_books': true,
                'edit_books': true,
                'delete_books': true,
                'view_students': true,
                'add_students': true,
                'edit_students': true,
                'delete_students': true,
                'view_history': true,
                'manage_staff': true,
                'manage_settings': true,
                'view_dashboard': true
            };
        }

        const newStaff = {
            username,
            password,
            role,
            name,
            phone,
            permissions: permissions
        };
        DB.users.push(newStaff);
        saveDB();
        closeModal('addStaffModal');
        addStaffForm.reset();
        renderStaff();
        showGeneratedCredentials(username, password);
        toast(`"${newStaff.name}" tizimga ${newStaff.role === 'admin' ? 'administrator' : 'kutubxonachi'} sifatida qo'shildi!`, 'success');
    });

    // Edit Staff Form
    const editStaffForm = document.getElementById('editStaffForm');
    if (editStaffForm) {
        editStaffForm.addEventListener('submit', function (e) {
            e.preventDefault();

            if (!hasPermission('manage_staff')) {
                toast("Sizda hodimni tahrirlash uchun ruxsat yo'q!", 'error');
                return;
            }

            const username = document.getElementById('editStaffUsername').value;
            const nameInput = document.getElementById('editStaffName');
            const phoneInput = document.getElementById('editStaffPhone');
            const roleSelect = document.getElementById('editStaffRole');

            const name = nameInput.value;
            const phone = formatUzPhone(phoneInput.value);

            const idx = DB.users.findIndex(u => u.username === username);
            if (idx === -1) {
                toast("Hodim topilmadi!", 'error');
                return;
            }

            DB.users[idx].name = name;
            DB.users[idx].phone = phone || DB.users[idx].phone;
            DB.users[idx].role = roleSelect.value;

            const permissionCheckboxes = document.querySelectorAll('#editStaffPermissions input[type="checkbox"]');
            permissionCheckboxes.forEach(cb => {
                const permName = cb.getAttribute('data-perm');
                if (permName) {
                    if (!DB.users[idx].permissions) DB.users[idx].permissions = {};
                    DB.users[idx].permissions[permName] = cb.checked;
                }
            });

            saveDB();
            closeModal('editStaffModal');
            renderStaff();

            if (currentUser && currentUser.username === username) {
                currentUser.name = name;
                document.getElementById('adminNameDisplay').textContent = name;
                document.getElementById('dashGreetName').textContent = name;
            }

            toast("Hodim ma'lumotlari yangilandi!", 'success');
        });
    }

    // My Account Form
    const myAccountForm = document.getElementById('myAccountForm');
    if (myAccountForm) myAccountForm.addEventListener('submit', e => {
        e.preventDefault();
        const errorBox = document.getElementById('myAccountError');
        if (errorBox) errorBox.classList.add('hidden');
        const showError = (msg) => {
            if (errorBox) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); }
            else toast(msg, 'error');
        };

        if (!currentUser) return;
        const idx = DB.users.findIndex(u => u.username === currentUser.username);
        if (idx === -1) { showError("Hisob topilmadi!"); return; }

        const currentPassInput = document.getElementById('myAccountCurrentPassword').value;
        if (DB.users[idx].password !== currentPassInput) {
            showError("Joriy parol noto'g'ri!");
            return;
        }

        const newUsername = document.getElementById('myAccountNewUsername').value.trim();
        const newPassword = document.getElementById('myAccountNewPassword').value.trim();

        if (newUsername && newUsername !== DB.users[idx].username) {
            if (DB.users.find(u => u.username === newUsername)) {
                showError("Bu login allaqachon band! Boshqa login tanlang.");
                return;
            }
            DB.users[idx].username = newUsername;
            currentUser.username = newUsername;
        }

        if (newPassword) {
            const passCheck = validateStrongPassword(newPassword);
            if (!passCheck.valid) { showError(passCheck.message); return; }
            DB.users[idx].password = newPassword;
        }

        saveDB();
        closeModal('myAccountModal');
        myAccountForm.reset();
        toast("Hisobingiz ma'lumotlari yangilandi!", 'success');
    });

    const qrForm = document.getElementById('qrGenerateForm');
    if (qrForm) qrForm.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(qrForm);
        const title = fd.get('title');
        const author = fd.get('author');
        const isbn = fd.get('isbn') || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;
        const qrData = JSON.stringify({ type: 'library_book', title, author, isbn, shelf: fd.get('shelf'), status: fd.get('status') });
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}&color=000000&bgcolor=ffffff`;
        const preview = document.getElementById('qrPreview');
        preview.innerHTML = `
            <div class="qr-success">
                <div class="qr-img-wrap">
                    <img src="${qrUrl}" alt="QR kod" width="220" height="220">
                </div>
                <h4>${title}</h4>
                <p>${author} • ${isbn}</p>
                <div class="qr-download-btns">
                    <button class="btn btn-primary" onclick="downloadQrImage('${qrUrl}', 'qr-${isbn.replace(/'/g, "\\'")}.png')">
                        <i class="fa-solid fa-download"></i> Yuklab olish
                    </button>
                    <button class="btn btn-outline" onclick="addBookFromQRDirect('${title}','${author}','${isbn}','${fd.get('shelf')}','${fd.get('status')}')">
                        <i class="fa-solid fa-plus"></i> Fondga qo'shish
                    </button>
                </div>
            </div>
        `;
        toast("QR-Kod muvaffaqiyatli yaratildi!", 'success');
    });

    const simBtn = document.getElementById('simulateScanBtn');
    if (simBtn) simBtn.addEventListener('click', simulateScan);

    const searchInput = document.getElementById('globalSearch');
    const searchDropdown = document.getElementById('searchDropdown');
    if (searchInput && searchDropdown) {
        searchInput.addEventListener('input', () => {
            const q = searchInput.value.toLowerCase().trim();
            if (!q) { searchDropdown.classList.remove('show'); return; }
            const results = [
                ...DB.books.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).slice(0, 3).map(b => ({ icon: 'fa-book', title: b.title, sub: b.author, action: () => navigateTo('kitoblar-fondi') })),
                ...DB.students.filter(s => s.name.toLowerCase().includes(q)).slice(0, 2).map(s => ({ icon: 'fa-user', title: s.name, sub: s.studentId, action: () => navigateTo('oquvchilar') }))
            ];
            if (!results.length) { searchDropdown.classList.remove('show'); return; }
            searchDropdown.innerHTML = results.map((r, i) => `
                <div class="search-result-item" onclick="handleSearchClick(${i})">
                    <i class="fa-solid ${r.icon}"></i>
                    <div><div class="sri-title">${r.title}</div><div class="sri-sub">${r.sub}</div></div>
                </div>
            `).join('');
            searchDropdown._results = results;
            searchDropdown.classList.add('show');
        });
        document.addEventListener('click', e => { if (!searchInput.contains(e.target)) searchDropdown.classList.remove('show'); });
    }

    renderRecentActivity();

    const dashScan = document.getElementById('dashScanPreview');
    if (dashScan) dashScan.addEventListener('click', () => openModal('scannerModal'));

    initPDFFeatures();
    updateDashboardStats();
}

function handleSearchClick(i) {
    const dd = document.getElementById('searchDropdown');
    if (dd._results && dd._results[i]) dd._results[i].action();
    dd.classList.remove('show');
    document.getElementById('globalSearch').value = '';
}

// ============ RENDER STUDENTS ============
function renderStudents(filter = '') {
    const tbody = document.getElementById('studentsTableBody');
    if (!tbody) return;

    if (!hasPermission('view_students')) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-3)">
            <i class="fa-solid fa-lock" style="font-size:24px;display:block;margin-bottom:12px;"></i>
            Sizda o'quvchilarni ko'rish uchun ruxsat yo'q! Admin bilan bog'lanishingiz kerak.
        </td></tr>`;
        document.getElementById('studentsCount').textContent = 'Jami: 0 ta o\'quvchi';
        updateDashboardStats();
        return;
    }

    const statusFilter = document.getElementById('studentStatusFilter')?.value || '';
    const search = filter || document.getElementById('studentSearch')?.value.toLowerCase() || '';

    const filtered = DB.students.filter(s => {
        const matchSearch = !search || s.name.toLowerCase().includes(search) || s.studentId.toLowerCase().includes(search) || s.phone.includes(search);
        const matchStatus = !statusFilter || s.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const canEdit = hasPermission('edit_students');
    const canDelete = hasPermission('delete_students');

    tbody.innerHTML = filtered.map(s => `
        <tr>
            <td>
                <strong>${s.name}</strong>
                ${s.gender ? `<br><span style="font-size:11px;color:var(--text-3)">${s.gender === 'erkak' ? '👨 Erkak' : '👩 Ayol'}</span>` : ''}
                ${s.birthDate ? `<br><span style="font-size:11px;color:var(--text-3)">${s.birthDate}</span>` : ''}
            </td>
            <td><code style="font-size:12px;color:var(--text-3)">${s.studentId}</code></td>
            <td>
                ${s.phone}
            </td>
            <td><span style="font-size:13px">${s.books > 0 ? `<span style="color:var(--warning)">${s.books} ta kitob</span>` : '<span style="color:var(--success)">0</span>'}</span></td>
            <td><span class="badge-status ${s.status}">${s.status === 'faol' ? 'Faol' : 'Nofaol'}</span></td>
            <td>
                <div class="action-btns">
                    ${canEdit ? `<button class="btn-icon edit" onclick="editStudent(${s.id})" title="Tahrirlash"><i class="fa-solid fa-pen"></i></button>` : ''}
                    ${canDelete ? `<button class="btn-icon delete" onclick="confirmDeleteStudent(${s.id})" title="O'chirish"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
            </td>
        </tr>
    `).join('') || `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-3)">O'quvchi topilmadi</td></tr>`;

    document.getElementById('studentsCount').textContent = `Jami: ${filtered.length} ta o'quvchi`;
    updateDashboardStats();
}

function filterStudents() { renderStudents(); }

function editStudent(id) {
    if (!hasPermission('edit_students')) {
        toast("Sizda o'quvchini tahrirlash uchun ruxsat yo'q!", 'error');
        return;
    }
    const s = DB.students.find(s => s.id === id);
    if (!s) return;
    document.getElementById('editStudentId').value = s.id;
    document.getElementById('editStudentName').value = s.name;
    document.getElementById('editStudentPhone').value = s.phone;
    document.getElementById('editStudentStatus').value = s.status;
    openModal('editStudentModal');
}

function confirmDeleteStudent(id) {
    if (!hasPermission('delete_students')) {
        toast("Sizda o'quvchini o'chirish uchun ruxsat yo'q!", 'error');
        return;
    }
    const s = DB.students.find(s => s.id === id);
    if (!s) return;
    document.getElementById('confirmMessage').textContent = `"${s.name}" o'quvchini o'chirmoqchimisiz?`;
    document.getElementById('confirmOkBtn').onclick = () => {
        DB.students = DB.students.filter(s => s.id !== id);
        saveDB();
        closeModal('confirmModal');
        renderStudents();
        toast("O'quvchi o'chirildi", 'success');
        updateDashboardStats();
    };
    openModal('confirmModal');
}

// ============ STAFF MANAGEMENT ============

function generateStaffCredentials(name) {
    const base = (name || 'hodim')
        .toLowerCase()
        .replace(/[^a-z\s]/gi, '')
        .trim()
        .split(/\s+/)[0] || 'hodim';

    let username;
    do {
        username = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    } while (DB.users.find(u => u.username === username));

    return { username, password: generateStrongRandomPassword() };
}

function generateStrongRandomPassword(length = 10) {
    const lower = 'abcdefghijkmnpqrstuvwxyz';
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const digits = '23456789';
    const symbols = '!@#$%&*';
    const all = lower + upper + digits + symbols;

    const pick = (set) => set[Math.floor(Math.random() * set.length)];

    let chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
    while (chars.length < length) chars.push(pick(all));

    for (let i = chars.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
}

function showGeneratedCredentials(username, password) {
    document.getElementById('generatedStaffUsername').value = username;
    document.getElementById('generatedStaffPassword').value = password;
    openModal('staffCredentialsModal');
}

function copyStaffCredentials() {
    const username = document.getElementById('generatedStaffUsername').value;
    const password = document.getElementById('generatedStaffPassword').value;
    const text = `Login: ${username}\nParol: ${password}`;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => toast("Nusxalandi!", 'success')).catch(() => toast("Nusxalashda xatolik", 'error'));
    } else {
        toast("Nusxalash brauzeringizda qo'llab-quvvatlanmaydi", 'error');
    }
}

function resetStaffPassword() {
    if (!hasPermission('manage_staff')) {
        toast("Sizda parolni reset qilish uchun ruxsat yo'q!", 'error');
        return;
    }
    const username = document.getElementById('editStaffUsername').value;
    const idx = DB.users.findIndex(u => u.username === username);
    if (idx === -1) return;
    const newPassword = generateStrongRandomPassword();
    DB.users[idx].password = newPassword;
    saveDB();
    closeModal('editStaffModal');
    renderStaff();
    showGeneratedCredentials(DB.users[idx].username, newPassword);
    toast("Yangi parol yaratildi!", 'success');
}

function openMyAccountModal() {
    if (!currentUser) return;
    const errorBox = document.getElementById('myAccountError');
    if (errorBox) errorBox.classList.add('hidden');
    document.getElementById('myAccountForm')?.reset();
    document.getElementById('myAccountCurrentUsername').value = currentUser.username || '';
    openModal('myAccountModal');
}

function renderStaff() {
    const tbody = document.getElementById('staffTableBody');
    if (!tbody) return;

    if (!hasPermission('manage_staff')) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-3)">
            <i class="fa-solid fa-lock" style="font-size:24px;display:block;margin-bottom:12px;"></i>
            Sizda hodimlarni ko'rish uchun ruxsat yo'q! Admin bilan bog'lanishingiz kerak.
        </td></tr>`;
        const countEl = document.getElementById('staffCount');
        if (countEl) countEl.textContent = 'Jami: 0 ta hodim';
        return;
    }

    const search = (document.getElementById('staffSearch')?.value || '').toLowerCase().trim();

    const filtered = DB.users.filter(u => {
        if (!search) return true;
        return (u.name || '').toLowerCase().includes(search) ||
            (u.username || '').toLowerCase().includes(search) ||
            (u.phone || '').includes(search);
    });

    tbody.innerHTML = filtered.map(u => `
        <tr>
            <td><strong>${u.name}</strong></td>
            <td><code style="font-size:12px;color:var(--text-3)">${u.username}</code></td>
            <td>${u.phone || '—'}</td>
            <td><span class="badge-status ${u.role === 'admin' ? 'faol' : 'nofaol'}">${u.role === 'admin' ? 'Administrator' : 'Kutubxonachi'}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon edit" onclick="editStaff('${u.username}')" title="Tahrirlash"><i class="fa-solid fa-pen"></i></button>
                    ${u.username !== 'admin' ? `<button class="btn-icon delete" onclick="confirmDeleteStaff('${u.username}')" title="O'chirish"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
            </td>
        </tr>
    `).join('') || `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-3)">Hodim topilmadi</td></tr>`;

    const countEl = document.getElementById('staffCount');
    if (countEl) countEl.textContent = `Jami: ${DB.users.length} ta hodim`;
}

function editStaff(username) {
    if (!hasPermission('manage_staff')) {
        toast("Sizda hodimni tahrirlash uchun ruxsat yo'q!", 'error');
        return;
    }
    const u = DB.users.find(u => u.username === username);
    if (!u) return;

    document.getElementById('editStaffUsername').value = u.username;
    document.getElementById('editStaffUsernameDisplay').value = u.username;
    document.getElementById('editStaffName').value = u.name;
    document.getElementById('editStaffPhone').value = u.phone || '';
    document.getElementById('editStaffRole').value = u.role;

    const permissionsContainer = document.getElementById('editStaffPermissions');
    if (permissionsContainer) {
        const allPermissions = [
            { key: 'view_books', label: 'Kitoblarni ko\'rish' },
            { key: 'add_books', label: 'Kitob qo\'shish' },
            { key: 'edit_books', label: 'Kitob tahrirlash' },
            { key: 'delete_books', label: 'Kitob o\'chirish' },
            { key: 'view_students', label: 'O\'quvchilarni ko\'rish' },
            { key: 'add_students', label: 'O\'quvchi qo\'shish' },
            { key: 'edit_students', label: 'O\'quvchi tahrirlash' },
            { key: 'delete_students', label: 'O\'quvchi o\'chirish' },
            { key: 'view_history', label: 'Tarixni ko\'rish' },
            { key: 'manage_staff', label: 'Hodimlarni boshqarish' },
            { key: 'manage_settings', label: 'Sozlamalarni boshqarish' },
            { key: 'view_dashboard', label: 'Bosh sahifa statistikasi' }
        ];

        permissionsContainer.innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
                ${allPermissions.map(p => `
                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-2);cursor:pointer;">
                        <input type="checkbox" data-perm="${p.key}" ${u.permissions && u.permissions[p.key] ? 'checked' : ''}>
                        ${p.label}
                    </label>
                `).join('')}
            </div>
        `;
    }

    openModal('editStaffModal');
}

function confirmDeleteStaff(username) {
    if (!hasPermission('manage_staff')) {
        toast("Sizda hodimni o'chirish uchun ruxsat yo'q!", 'error');
        return;
    }
    const u = DB.users.find(u => u.username === username);
    if (!u) return;
    if (currentUser && currentUser.username === username) {
        toast("O'zingizni tizimdan o'chira olmaysiz!", 'error');
        return;
    }
    document.getElementById('confirmMessage').textContent = `"${u.name}" hodimni o'chirmoqchimisiz?`;
    document.getElementById('confirmOkBtn').onclick = () => {
        DB.users = DB.users.filter(u => u.username !== username);
        saveDB();
        closeModal('confirmModal');
        renderStaff();
        toast("Hodim o'chirildi", 'success');
    };
    openModal('confirmModal');
}

// ============ RENDER HISTORY ============
function renderHistory() {
    const tbody = document.getElementById('historyTableBody');
    if (!tbody) return;

    if (!hasPermission('view_history')) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-3)">
            <i class="fa-solid fa-lock" style="font-size:24px;display:block;margin-bottom:12px;"></i>
            Sizda tarixni ko'rish uchun ruxsat yo'q! Admin bilan bog'lanishingiz kerak.
        </td></tr>`;
        return;
    }

    tbody.innerHTML = [...DB.history].reverse().map(h => `
        <tr>
            <td style="font-size:13px;color:var(--text-3)">${h.date}</td>
            <td><span class="action-badge ${h.action === 'olish' ? 'olish' : 'qaytarish'}">${h.action === 'olish' ? '<i class="fa-solid fa-arrow-right"></i> Olish' : (h.action === "qo'shish" ? '<i class="fa-solid fa-plus"></i> Qo\'shish' : '<i class="fa-solid fa-rotate-left"></i> Qaytarish')}</span></td>
            <td><strong>${h.book}</strong></td>
            <td>${h.student}</td>
            <td style="color:var(--text-3)">${h.librarian}</td>
        </tr>
    `).join('') || `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-3)">Tarix bo'sh</td></tr>`;
}

function addHistoryEntry(action, book, student) {
    const now = new Date();
    const dateStr = `${now.getDate().toString().padStart(2, '0')}-${(now.getMonth() + 1).toString().padStart(2, '0')}, ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    DB.history.push({
        id: DB.nextHistoryId++,
        date: dateStr,
        action,
        book,
        student,
        librarian: currentUser ? currentUser.name : DB.settings.adminName || 'Administrator'
    });
    saveDB();
    updateDashboardStats();
}

// ============ RENDER RECENT ACTIVITY ============
function renderRecentActivity() {
    const tbody = document.getElementById('recentActivityTable');
    if (!tbody) return;

    if (!hasPermission('view_dashboard') && !hasPermission('view_history')) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-3)">Ma'lumot yo'q</td></tr>`;
        return;
    }

    const recent = [...DB.history].reverse().slice(0, 6);
    tbody.innerHTML = recent.map(h => `
        <tr>
            <td><strong>${h.book}</strong></td>
            <td>${h.student}</td>
            <td><span class="action-badge ${h.action === 'olish' ? 'olish' : 'qaytarish'}">${h.action === 'olish' ? 'Olish' : (h.action === "qo'shish" ? 'Qo\'shish' : 'Qaytarish')}</span></td>
            <td style="font-size:12px;color:var(--text-3)">${h.date}</td>
            <td><span class="badge-status ${h.action === 'olish' ? 'berilgan' : 'mavjud'}">${h.action === 'olish' ? 'Berilgan' : (h.action === "qo'shish" ? 'Mavjud' : 'Qaytarildi')}</span></td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-3)">Ma\'lumot yo\'q</td></tr>';

    updateDashboardStats();
}

// ============ SCANNER ============
let scannedBook = null;

function simulateScan() {
    const btn = document.getElementById('simulateScanBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Skanerlanmoqda...';

    setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Skanerlashni Simulyatsiya Qilish';

        const randomBook = DB.books[Math.floor(Math.random() * DB.books.length)];
        scannedBook = randomBook;

        document.getElementById('scannedTitle').textContent = randomBook.title;
        document.getElementById('scannedAuthor').textContent = randomBook.author;
        document.getElementById('scannedISBN').textContent = randomBook.isbn || '—';
        document.getElementById('scannedShelf').textContent = randomBook.shelf || '—';

        const statusEl = document.getElementById('scannedStatus');
        const statusLabel = { mavjud: 'Mavjud', berilgan: 'Berilgan', tamirda: "Ta'mirda" };
        statusEl.textContent = statusLabel[randomBook.status] || randomBook.status;
        statusEl.className = `badge-status ${randomBook.status}`;

        document.getElementById('scannerView').classList.add('hidden');
        document.getElementById('scanResultView').classList.remove('hidden');

        const pdfBtnContainer = document.getElementById('scannerPdfButtonContainer') || (() => {
            const container = document.createElement('div');
            container.id = 'scannerPdfButtonContainer';
            const scanActions = document.querySelector('#scanResultView .scan-actions');
            if (scanActions) scanActions.after(container);
            return container;
        })();

        if (randomBook.pdfId) {
            pdfBtnContainer.innerHTML = `<button class="btn pdf-read-btn-scanner w-full mt-8" onclick="readScannedBookPDF()"><i class="fa-solid fa-book-open"></i> Kitobni O'qish (PDF)</button>`;
        } else {
            pdfBtnContainer.innerHTML = '';
        }

        if (typeof populateStudentSelect === 'function') populateStudentSelect();
        toast("Kitob ma'lumotlari aniqlandi!", 'success');
    }, 1500);
}

function populateStudentSelect() {
    const input = document.getElementById('borrowStudentName');
    if (input) input.value = '';
}

function resetScanner() {
    document.getElementById('scannerView').classList.remove('hidden');
    document.getElementById('scanResultView').classList.add('hidden');
    const pdfBtnContainer = document.getElementById('scannerPdfButtonContainer');
    if (pdfBtnContainer) pdfBtnContainer.innerHTML = '';
    scannedBook = null;
}

function borrowBook() {
    if (!scannedBook) return;
    if (scannedBook.status === 'berilgan') { toast("Bu kitob allaqachon berilgan!", 'error'); return; }
    if (scannedBook.status === 'tamirda') { toast("Bu kitob ta'mirda, berib bo'lmaydi!", 'error'); return; }

    const input = document.getElementById('borrowStudentName');
    const finalName = input ? formatFullName(input.value.trim()) : '';
    if (!finalName) { toast("Iltimos, avval o'quvchi F.I.SH ni kiriting!", 'error'); return; }

    const borrowDaysInput = document.getElementById('borrowDays');
    const loanDays = borrowDaysInput ? parseInt(borrowDaysInput.value) || 16 : 16;

    const idx = DB.books.findIndex(b => b.id === scannedBook.id);
    if (idx !== -1) {
        DB.books[idx].status = 'berilgan';
        DB.books[idx].borrower = finalName;
        DB.books[idx].dueDate = Date.now() + (loanDays * 86400000);
    }

    const student = DB.students.find(s => s.name.toLowerCase() === finalName.toLowerCase());
    if (student) student.books = (student.books || 0) + 1;

    addHistoryEntry('olish', scannedBook.title, finalName);
    addNotification('warning', `"${scannedBook.title}" kitobi ${finalName}ga ${loanDays} kunga berildi.`);
    saveDB();
    closeModal('scannerModal');
    resetScanner();
    toast(`"${scannedBook.title}" ${finalName}ga berildi!`, 'success');
    if (currentPage === 'kitoblar-fondi') renderBooks();
    if (currentPage === 'oquvchilar') renderStudents();
    renderRecentActivity();
    updateDashboardStats();
}

function returnBook() {
    if (!scannedBook) return;

    const input = document.getElementById('borrowStudentName');
    const finalName = input ? formatFullName(input.value.trim()) : '';
    if (!finalName) { toast("Iltimos, avval o'quvchi F.I.SH ni kiriting!", 'error'); return; }

    const idx = DB.books.findIndex(b => b.id === scannedBook.id);
    if (idx !== -1) {
        DB.books[idx].status = 'mavjud';
        delete DB.books[idx].borrower;
        delete DB.books[idx].dueDate;
    }

    const student = DB.students.find(s => s.name.toLowerCase() === finalName.toLowerCase());
    if (student && student.books > 0) student.books -= 1;

    addHistoryEntry('qaytarish', scannedBook.title, finalName);
    addNotification('success', `"${scannedBook.title}" kitobi ${finalName} tomonidan qaytarildi.`);
    saveDB();
    closeModal('scannerModal');
    resetScanner();
    toast(`"${scannedBook.title}" ${finalName} tomonidan qaytarildi!`, 'success');
    if (currentPage === 'kitoblar-fondi') renderBooks();
    if (currentPage === 'oquvchilar') renderStudents();
    renderRecentActivity();
    updateDashboardStats();
}

// ============ QR GENERATOR ADD BOOK ============
function addBookFromQR() {
    const form = document.getElementById('qrGenerateForm');
    if (!form) return;
    const fd = new FormData(form);
    const title = fd.get('title');
    if (!title) { toast("Kitob nomini kiriting!", 'error'); return; }
    const isbn = fd.get('isbn') || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;
    addBookFromQRDirect(title, fd.get('author'), isbn, fd.get('shelf'), fd.get('status'));
}

function addBookFromQRDirect(title, author, isbn, shelf, status) {
    if (!hasPermission('add_books')) {
        toast("Sizda kitob qo'shish uchun ruxsat yo'q!", 'error');
        return;
    }
    DB.books.unshift({ id: DB.nextBookId++, isbn, title, author, shelf: shelf || '—', status: status || 'mavjud' });
    addHistoryEntry('qo\'shish', title, 'Yangi qo\'shildi');
    saveDB();
    toast(`"${title}" kitoblar fondiga qo'shildi!`, 'success');
    updateDashboardStats();
}

// ============ SETTINGS ============
function loadSettingsPage() {
    if (!hasPermission('manage_settings')) {
        const settingsContainer = document.querySelector('.settings-grid');
        if (settingsContainer) {
            settingsContainer.innerHTML = `
                <div class="card" style="grid-column:1/-1;">
                    <div class="card-body" style="text-align:center;padding:48px;">
                        <i class="fa-solid fa-lock" style="font-size:48px;color:var(--text-3);margin-bottom:16px;display:block;"></i>
                        <h3 style="margin-bottom:12px;">Ruxsat yo'q!</h3>
                        <p style="color:var(--text-3);">Sizda sozlamalarni boshqarish uchun ruxsat yo'q. Admin bilan bog'lanishingiz kerak.</p>
                    </div>
                </div>
            `;
        }
        return;
    }

    const s = DB.settings;
    if (document.getElementById('libName')) document.getElementById('libName').value = s.libName || '';
    if (document.getElementById('libAddress')) document.getElementById('libAddress').value = s.libAddress || '';
    if (document.getElementById('libPhone')) document.getElementById('libPhone').value = s.libPhone || '';
    if (document.getElementById('loanDays')) document.getElementById('loanDays').value = s.loanDays || 15;
    if (document.getElementById('adminName')) document.getElementById('adminName').value = s.adminName || 'Administrator';
    if (document.getElementById('adminEmail')) document.getElementById('adminEmail').value = s.adminEmail || '';

    if (document.getElementById('statsBooks')) document.getElementById('statsBooks').textContent = DB.books.length.toLocaleString('uz-UZ');
    if (document.getElementById('statsStudents')) document.getElementById('statsStudents').textContent = DB.students.length.toLocaleString('uz-UZ');
    if (document.getElementById('statsHistory')) document.getElementById('statsHistory').textContent = DB.history.length.toLocaleString('uz-UZ');
}

function saveLibSettings() {
    if (!hasPermission('manage_settings')) {
        toast("Sizda sozlamalarni o'zgartirish uchun ruxsat yo'q!", 'error');
        return;
    }
    DB.settings.libName = document.getElementById('libName')?.value || DB.settings.libName;
    DB.settings.libAddress = document.getElementById('libAddress')?.value || DB.settings.libAddress;
    DB.settings.libPhone = document.getElementById('libPhone')?.value || DB.settings.libPhone;
    DB.settings.loanDays = parseInt(document.getElementById('loanDays')?.value) || 15;
    saveDB();
    toast("Kutubxona ma'lumotlari saqlandi!", 'success');
}

function saveAdminSettings() {
    if (!hasPermission('manage_settings')) {
        toast("Sizda admin ma'lumotlarini o'zgartirish uchun ruxsat yo'q!", 'error');
        return;
    }
    const newName = document.getElementById('adminName')?.value || '';
    if (newName) {
        DB.settings.adminName = newName;
        document.getElementById('adminName').value = newName;
        document.getElementById('adminNameDisplay').textContent = newName;
        document.getElementById('dashGreetName').textContent = newName;
    }
    DB.settings.adminEmail = document.getElementById('adminEmail')?.value || DB.settings.adminEmail;
    const pass = document.getElementById('adminPass')?.value;
    if (pass) {
        const passCheck = validateStrongPassword(pass);
        if (!passCheck.valid) { toast(passCheck.message, 'error'); return; }
        toast("Parol yangilandi!", 'success');
        document.getElementById('adminPass').value = '';
    }
    saveDB();
    toast("Admin ma'lumotlari saqlandi!", 'success');
}

function setTheme(primary, secondary) {
    document.documentElement.style.setProperty('--primary', primary);
    document.documentElement.style.setProperty('--primary-2', secondary);
    document.documentElement.style.setProperty('--primary-glow', primary.replace(')', ',0.25)').replace('rgb', 'rgba'));
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    event.target.classList.add('active');
    toast("Rang mavzusi o'zgartirildi!", 'success');
}

function exportData() {
    const data = JSON.stringify(DB, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartkutubxona-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast("Ma'lumotlar eksport qilindi!", 'success');
}

function resetData() {
    if (!hasPermission('manage_settings')) {
        toast("Sizda ma'lumotlarni tozalash uchun ruxsat yo'q!", 'error');
        return;
    }
    document.getElementById('confirmMessage').textContent = "Barcha ma'lumotlarni o'chirmoqchimisiz? Bu amalni qaytarib bo'lmaydi!";
    document.getElementById('confirmOkBtn').onclick = () => {
        localStorage.removeItem('smartkutubxona_db');
        closeModal('confirmModal');
        toast("Ma'lumotlar tozalandi. Sahifa yangilanmoqda...", 'info');
        setTimeout(() => location.reload(), 1500);
    };
    openModal('confirmModal');
}

// ============ KEYBOARD SHORTCUTS ============
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        const openedOverlay = document.querySelector('.modal-overlay.open');
        if (openedOverlay && openedOverlay.id === 'scannerModal') {
            stopCameraScanner();
        }
        document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        document.body.style.overflow = '';
        document.getElementById('notifPanel')?.classList.remove('show');
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('globalSearch')?.focus();
    }
});

// ============ DASHBOARD BANNER AND WORD PARSING ============
window.renderBanner = function () {
    const bannerImg = document.getElementById('dashboardBannerImg');
    const placeholder = document.getElementById('dashboardBannerPlaceholder');
    if (!bannerImg || !placeholder) return;

    if (DB.settings && DB.settings.dashboardBanner) {
        bannerImg.src = DB.settings.dashboardBanner;
        bannerImg.style.display = 'block';
        placeholder.style.display = 'none';
    } else {
        bannerImg.src = '';
        bannerImg.style.display = 'none';
        placeholder.style.display = 'block';
    }
};

window.handleBannerUpload = function (event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
        toast("Rasm hajmi juda katta! Iltimos, 2MB dan kichik rasm yuklang.", "error");
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const base64Data = e.target.result;
            if (!DB.settings) DB.settings = {};
            DB.settings.dashboardBanner = base64Data;
            saveDB();
            renderBanner();
            toast("Rasm muvaffaqiyatli yuklandi!", "success");
        } catch (err) {
            toast("Rasm saqlashda xatolik yuz berdi. Hajmi kichikroq rasm sinab ko'ring.", "error");
        }
    };
    reader.readAsDataURL(file);
};

window.removeBannerImage = function () {
    if (DB.settings && DB.settings.dashboardBanner) {
        delete DB.settings.dashboardBanner;
        saveDB();
        renderBanner();
        toast("Rasm o'chirildi", "info");
    }
};

window.handleWordUpload = function (event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.docx')) {
        toast("Faqat .docx (Word) fayllarini yuklash mumkin!", "error");
        return;
    }

    toast("Word fayl o'qilmoqda...", "info");

    const reader = new FileReader();
    reader.onload = function (loadEvent) {
        const arrayBuffer = loadEvent.target.result;

        if (typeof mammoth === 'undefined') {
            toast("Mammoth.js kutubxonasi yuklanmagan. Iltimos Internet aloqasini tekshiring.", "error");
            return;
        }

        mammoth.extractRawText({ arrayBuffer: arrayBuffer })
            .then(function (result) {
                const text = result.value.trim();

                if (!text) {
                    toast("Fayl ichida matn topilmadi!", "error");
                    return;
                }

                const bookTitle = file.name.substring(0, file.name.lastIndexOf('.'));

                const form = document.getElementById('qrGenerateForm');
                if (form) {
                    form.elements['title'].value = bookTitle;
                    form.elements['author'].value = "Word Fayl";
                }

                const qrText = text.substring(0, 1500);
                const isbn = `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;

                const qrData = JSON.stringify({
                    type: 'word_book',
                    title: bookTitle,
                    content: qrText
                });

                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}&color=000000&bgcolor=ffffff`;

                const preview = document.getElementById('qrPreview');
                preview.innerHTML = `
                    <div class="qr-success" style="text-align: center; color: white;">
                        <div class="qr-img-wrap" style="background: white; padding: 10px; display: inline-block; border-radius: 12px; margin-bottom: 12px;">
                            <img src="${qrUrl}" alt="QR kod" width="220" height="220">
                        </div>
                        <h4 style="margin-bottom: 6px; font-size: 16px;">${bookTitle}</h4>
                        <p style="font-size:12px; color:rgba(255,255,255,0.7); max-height:80px; overflow-y:auto; margin:8px 0; padding:8px; background:rgba(255,255,255,0.05); border-radius:8px; text-align:left; line-height: 1.4; border: 1px solid rgba(255,255,255,0.1);">
                            <strong>Matn preview:</strong><br>
                            ${text.substring(0, 250)}...
                        </p>
                        <div class="qr-download-btns" style="display: flex; gap: 8px; justify-content: center; margin-top: 12px;">
                            <button class="btn btn-primary" style="flex: 1;" onclick="downloadQrImage('${qrUrl}', 'qr-${bookTitle.replace(/'/g, "\\'")}.png')">
                                <i class="fa-solid fa-download"></i> Yuklab olish
                            </button>
                            <button class="btn btn-outline" style="flex: 1;" onclick="addBookFromQRDirect('${bookTitle}','Word Fayl','${isbn}','Fayldan','Mavjud')">
                                <i class="fa-solid fa-plus"></i> Fondga qo'shish
                            </button>
                        </div>
                    </div>
                `;
                toast("Word fayl o'qildi va QR-Kod yaratildi!", "success");
            })
            .catch(function (err) {
                console.error(err);
                toast("Faylni o'qishda xatolik yuz berdi!", "error");
            });
    };
    reader.readAsArrayBuffer(file);
};

// ============ PREMIUM QR-CODE IMAGE DOWNLOADER ============
window.downloadQrImage = async function (qrUrl, filename) {
    try {
        toast("Rasm yuklab olinmoqda...", "info");
        const response = await fetch(qrUrl);
        if (!response.ok) throw new Error("Yuklab olishda xatolik");
        const blob = await response.blob();

        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename.endsWith('.png') ? filename : (filename + '.png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
        toast("QR-kod muvaffaqiyatli yuklab olindi!", "success");
    } catch (err) {
        console.error("QR download error:", err);
        window.open(qrUrl, '_blank');
        toast("QR-kod yangi oynada ochildi, uni o'ng tugmani bosib saqlashingiz mumkin.", "warning");
    }
};

// ============ INDEXEDDB STORAGE FOR PDFS ============
const DB_NAME = 'SmartKutubxona_PDF_DB';
const DB_VERSION = 1;
const STORE_NAME = 'pdf_documents';

function getIDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
    });
}

async function savePDFToIDB(id, title, author, isbn, fileBlob) {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const data = { id, title, author, isbn, fileBlob, timestamp: new Date().getTime() };
        const request = store.put(data);
        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}

async function getPDFFromIDB(id) {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function deletePDFFromIDB(id) {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);
        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
    });
}

// ============ PDF FEATURE GLOBALS ============
let currentUploadedPdfBlob = null;
let currentUploadedPdfName = '';
let currentUploadedPdfSize = 0;

let currentPdfDoc = null;
let currentPdfPageNum = 1;
let currentPdfZoom = 1.0;
let currentPdfId = '';

// ============ WORD FEATURE GLOBALS ============
let currentUploadedWordBlob = null;
let currentUploadedWordName = '';
let currentUploadedWordSize = 0;
let currentWordId = '';

// ============ PDF UPLOAD & PARSING LOGIC ============
function handlePDFFile(file) {
    if (!file.name.endsWith('.pdf')) {
        toast("Faqat .pdf formatidagi fayllar qabul qilinadi!", "error");
        return;
    }
    if (file.size > 30 * 1024 * 1024) {
        toast("Fayl hajmi juda katta! Maksimal hajm 30MB.", "error");
        return;
    }

    currentUploadedPdfBlob = file;
    currentUploadedPdfName = file.name;
    currentUploadedPdfSize = file.size;
    currentPdfId = 'pdf_' + new Date().getTime();

    document.getElementById('pdfFileName').textContent = file.name;
    document.getElementById('pdfFileSize').textContent = (file.size / 1024).toFixed(1) + ' KB';

    document.getElementById('pdfDropZone').classList.add('hidden');
    document.getElementById('pdfFileDetails').classList.remove('hidden');

    document.getElementById('pdfParsingProgress').classList.remove('hidden');

    parsePDFFile(file);
}

function parsePDFFile(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const arrayBuffer = e.target.result;

        if (typeof pdfjsLib === 'undefined') {
            toast("PDF.js kutubxonasi yuklanmagan! Internet aloqasini tekshiring.", "error");
            document.getElementById('pdfParsingProgress').classList.add('hidden');
            return;
        }

        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

        pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise.then(async (pdf) => {
            let bookTitle = file.name.substring(0, file.name.lastIndexOf('.'));
            let author = "PDF Muallifi";
            let isbn = `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;

            try {
                const meta = await pdf.getMetadata();
                if (meta && meta.info) {
                    if (meta.info.Title) bookTitle = meta.info.Title;
                    if (meta.info.Author) author = meta.info.Author;
                }
            } catch (err) {
                console.log("Metadata extraction failed:", err);
            }

            document.getElementById('pdfBookTitle').value = bookTitle;
            document.getElementById('pdfBookAuthor').value = author;
            document.getElementById('pdfBookIsbn').value = isbn;

            document.getElementById('pdfParsingProgress').classList.add('hidden');
            document.getElementById('pdfMetadataForm').classList.remove('hidden');

            toast("PDF fayl tahlil qilindi!", "success");
        }).catch(err => {
            console.error("PDF automatic parsing failed. Using manual fallback mode:", err);

            let bookTitle = file.name.substring(0, file.name.lastIndexOf('.'));
            let author = "PDF Muallifi";
            let isbn = `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;

            document.getElementById('pdfBookTitle').value = bookTitle;
            document.getElementById('pdfBookAuthor').value = author;
            document.getElementById('pdfBookIsbn').value = isbn;

            document.getElementById('pdfParsingProgress').classList.add('hidden');
            document.getElementById('pdfMetadataForm').classList.remove('hidden');

            toast("PDF tahlili muvaffaqiyatsiz bo'ldi. Ma'lumotlarni o'zingiz kiritishingiz mumkin.", "warning");
        });
    };
    reader.readAsArrayBuffer(file);
}

function resetPdfUpload() {
    currentUploadedPdfBlob = null;
    currentUploadedPdfName = '';
    currentUploadedPdfSize = 0;

    document.getElementById('pdfFileInput').value = '';
    document.getElementById('pdfDropZone').classList.remove('hidden');
    document.getElementById('pdfFileDetails').classList.add('hidden');
    document.getElementById('pdfParsingProgress').classList.add('hidden');
    document.getElementById('pdfMetadataForm').classList.add('hidden');
}

// ============ PDF BOOK FOND SAVER ============
window.addPdfBookDirect = async function (pdfId, title, author, isbn, shelf) {
    if (!hasPermission('add_books')) {
        toast("Sizda kitob qo'shish uchun ruxsat yo'q!", 'error');
        return;
    }
    toast("Kitob saqlanmoqda...", "info");

    try {
        if (currentUploadedPdfBlob) {
            await savePDFToIDB(pdfId, title, author, isbn, currentUploadedPdfBlob);

            const safeTitle = title.replace(/[^\w\s\u0400-\u04FF\-]/g, '').trim().replace(/\s+/g, '_');
            fetch('/upload_file', {
                method: 'POST',
                headers: { 'X-File-Name': safeTitle + '.pdf', 'X-Folder': 'pdf_books', 'Content-Length': currentUploadedPdfBlob.size.toString() },
                body: currentUploadedPdfBlob
            }).catch(e => console.error("Fayl serverga yuklanmadi", e));
        } else {
            console.log("No active upload blob found; registering catalog record with server path fallback.");
        }

        const newBook = {
            id: DB.nextBookId++,
            isbn: isbn || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`,
            title: title,
            author: author,
            shelf: shelf || 'Javon-1',
            status: 'mavjud',
            pdfId: pdfId
        };

        const duplicate = DB.books.find(b => b.pdfId === pdfId);
        if (!duplicate) {
            DB.books.unshift(newBook);
            addHistoryEntry('qo\'shish', title, 'PDF kitob qo\'shildi');
            saveDB();
            toast(`"${title}" muvaffaqiyatli fondga qo'shildi!`, "success");
        } else {
            toast(`"${title}" kitobi allaqachon fondda mavjud!`, "info");
        }

        if (currentPage === 'kitoblar-fondi') renderBooks();
        updateDashboardStats();
    } catch (err) {
        console.error("IndexedDB error:", err);
        toast("Kitobni saqlashda xatolik yuz berdi!", "error");
    }
};

// ============ WORD UPLOAD & PARSING LOGIC ============
function handleWordFile(file) {
    if (!file.name.endsWith('.docx')) {
        toast("Faqat .docx formatidagi Word hujjatlar qabul qilinadi!", "error");
        return;
    }
    if (file.size > 30 * 1024 * 1024) {
        toast("Fayl hajmi juda katta! Maksimal hajm 30MB.", "error");
        return;
    }

    currentUploadedWordBlob = file;
    currentUploadedWordName = file.name;
    currentUploadedWordSize = file.size;
    currentWordId = 'word_' + new Date().getTime();

    document.getElementById('wordFileName').textContent = file.name;
    document.getElementById('wordFileSize').textContent = (file.size / 1024).toFixed(1) + ' KB';

    document.getElementById('wordDropZone').classList.add('hidden');
    document.getElementById('wordFileDetails').classList.remove('hidden');

    document.getElementById('wordParsingProgress').classList.remove('hidden');

    parseWordFile(file);
}

function parseWordFile(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const arrayBuffer = e.target.result;

        if (typeof mammoth === 'undefined') {
            toast("Word o'quvchi kutubxonasi yuklanmagan!", "error");
            document.getElementById('wordParsingProgress').classList.add('hidden');
            return;
        }

        mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
            .then(function (result) {
                let bookTitle = file.name.substring(0, file.name.lastIndexOf('.'));
                let author = "Word Muallifi";
                let isbn = `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;

                document.getElementById('wordBookTitle').value = bookTitle;
                document.getElementById('wordBookAuthor').value = author;
                document.getElementById('wordBookIsbn').value = isbn;

                document.getElementById('wordParsingProgress').classList.add('hidden');
                document.getElementById('wordMetadataForm').classList.remove('hidden');

                toast("Word hujjat tahlil qilindi!", "success");
            })
            .catch(function (err) {
                console.error("Word parsing failed. Using manual fallback:", err);

                let bookTitle = file.name.substring(0, file.name.lastIndexOf('.'));
                let author = "Word Muallifi";
                let isbn = `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`;

                document.getElementById('wordBookTitle').value = bookTitle;
                document.getElementById('wordBookAuthor').value = author;
                document.getElementById('wordBookIsbn').value = isbn;

                document.getElementById('wordParsingProgress').classList.add('hidden');
                document.getElementById('wordMetadataForm').classList.remove('hidden');

                toast("Word hujjatini qo'lda kiritish rejimi faollashdi.", "warning");
            });
    };
    reader.readAsArrayBuffer(file);
}

function resetWordUpload() {
    currentUploadedWordBlob = null;
    currentUploadedWordName = '';
    currentUploadedWordSize = 0;
    currentWordId = '';

    document.getElementById('wordFileInput').value = '';
    document.getElementById('wordDropZone').classList.remove('hidden');
    document.getElementById('wordFileDetails').classList.add('hidden');
    document.getElementById('wordParsingProgress').classList.add('hidden');
    document.getElementById('wordMetadataForm').classList.add('hidden');
}

// ============ WORD BOOK FOND SAVER ============
window.addWordBookDirect = async function (wordId, title, author, isbn, shelf) {
    if (!hasPermission('add_books')) {
        toast("Sizda kitob qo'shish uchun ruxsat yo'q!", 'error');
        return;
    }
    toast("Word kitob saqlanmoqda...", "info");

    try {
        if (currentUploadedWordBlob) {
            await savePDFToIDB(wordId, title, author, isbn, currentUploadedWordBlob);

            const safeTitle = title.replace(/[^\w\s\u0400-\u04FF\-]/g, '').trim().replace(/\s+/g, '_');
            fetch('/upload_file', {
                method: 'POST',
                headers: { 'X-File-Name': safeTitle + '.docx', 'X-Folder': 'word_books', 'Content-Length': currentUploadedWordBlob.size.toString() },
                body: currentUploadedWordBlob
            }).catch(e => console.error("Fayl serverga yuklanmadi", e));
        } else {
            console.log("No active upload blob found; registering Word record with server path fallback.");
        }

        const newBook = {
            id: DB.nextBookId++,
            isbn: isbn || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`,
            title: title,
            author: author,
            shelf: shelf || 'Javon-3',
            status: 'mavjud',
            wordId: wordId
        };

        const duplicate = DB.books.find(b => b.wordId === wordId);
        if (!duplicate) {
            DB.books.unshift(newBook);
            addHistoryEntry('qo\'shish', title, 'Word kitob qo\'shildi');
            saveDB();
            toast(`"${title}" muvaffaqiyatli fondga qo'shildi!`, "success");
        } else {
            toast(`"${title}" kitobi allaqachon fondda mavjud!`, "info");
        }

        if (currentPage === 'kitoblar-fondi') renderBooks();
        updateDashboardStats();
    } catch (err) {
        console.error("IndexedDB error:", err);
        toast("Word kitobni saqlashda xatolik yuz berdi!", "error");
    }
};

// ============ WORD RENDERING IN READER MODAL ============
window.openWordReader = async function (wordId, bookTitle) {
    toast("Word hujjat yuklanmoqda...", "info");
    try {
        let arrayBuffer;

        const docRecord = await getPDFFromIDB(wordId);
        if (docRecord && docRecord.fileBlob) {
            arrayBuffer = await docRecord.fileBlob.arrayBuffer();
        } else {
            console.log("Word file not found in IDB. Attempting server fallback...");
            const response = await fetch('word_books/sample.docx');
            if (!response.ok) {
                throw new Error("Local Word file not found");
            }
            const blob = await response.blob();
            arrayBuffer = await blob.arrayBuffer();
        }

        if (typeof mammoth === 'undefined') {
            toast("Word o'quvchi tizim yuklanmagan!", "error");
            return;
        }

        mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
            .then(function (result) {
                const viewer = document.getElementById('wordViewerContent');
                viewer.innerHTML = result.value;

                document.getElementById('wordReaderTitle').textContent = bookTitle;
                openModal('wordReaderModal');
                toast("Yoqimli mutolaa tilaymiz!", "success");
            })
            .catch(function (err) {
                console.error("Mammoth render error:", err);
                toast("Word hujjatini yuklashda xatolik!", "error");
            });

    } catch (err) {
        console.error("Word load fallback error:", err);
        toast("Hujjat saqlagichda ham, serverda ham topilmadi!", "error");
    }
};

// ============ PDF RENDERING IN READER MODAL ============
window.openPDFReader = async function (pdfId, bookTitle) {
    toast("Kitob yuklanmoqda...", "info");
    try {
        let arrayBuffer;

        const docRecord = await getPDFFromIDB(pdfId);
        if (docRecord && docRecord.fileBlob) {
            arrayBuffer = await docRecord.fileBlob.arrayBuffer();
        } else {
            console.log("PDF not found in IDB. Attempting server fallback...");
            const response = await fetch('pdf_books/sample.pdf');
            if (!response.ok) {
                throw new Error("Local file not found");
            }
            const blob = await response.blob();
            arrayBuffer = await blob.arrayBuffer();
        }

        currentPdfPageNum = 1;
        currentPdfZoom = 1.0;
        currentPdfId = pdfId;

        document.getElementById('pdfReaderTitle').textContent = bookTitle;
        document.getElementById('pdfCurrentPage').textContent = '1';
        document.getElementById('pdfZoomVal').textContent = '100%';

        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

        pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise.then((pdf) => {
            currentPdfDoc = pdf;
            document.getElementById('pdfTotalPages').textContent = pdf.numPages;
            renderPdfPage(1);
            openModal('pdfReaderModal');
            toast("Yoqimli mutolaa tilaymiz!", "success");
        }).catch(err => {
            console.error("PDF load error:", err);
            toast("PDF yuklashda xatolik yuz berdi!", "error");
        });
    } catch (err) {
        console.error("PDF load fallback error:", err);
        toast("Hujjat saqlagichda ham, serverda ham topilmadi!", "error");
    }
};

function renderPdfPage(num) {
    if (!currentPdfDoc) return;

    currentPdfDoc.getPage(num).then((page) => {
        const canvas = document.getElementById('pdfRenderCanvas');
        const ctx = canvas.getContext('2d');

        const viewport = page.getViewport({ scale: currentPdfZoom });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
            canvasContext: ctx,
            viewport: viewport
        };

        page.render(renderContext);
        document.getElementById('pdfCurrentPage').textContent = num;
    });
}

// ============ SCANNER READ FUNCTION ============
window.readScannedBookPDF = function () {
    if (scannedBook && scannedBook.pdfId) {
        closeModal('scannerModal');
        openPDFReader(scannedBook.pdfId, scannedBook.title);
    }
};

window.readScannedBookWord = function () {
    if (scannedBook && scannedBook.wordId) {
        closeModal('scannerModal');
        openWordReader(scannedBook.wordId, scannedBook.title);
    }
};

// ============ INITIALIZE PDF READERS AND LISTENERS ============
function initPDFFeatures() {
    document.querySelectorAll('.qr-gen-tabs .tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.qr-gen-tabs .tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => {
                c.classList.add('hidden');
                c.classList.remove('active');
            });
            btn.classList.add('active');
            const target = document.getElementById(btn.getAttribute('data-tab'));
            if (target) {
                target.classList.remove('hidden');
                target.classList.add('active');
            }
        });
    });

    const pdfDropZone = document.getElementById('pdfDropZone');
    const pdfFileInput = document.getElementById('pdfFileInput');

    if (pdfDropZone && pdfFileInput) {
        pdfDropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            pdfDropZone.classList.add('dragover');
        });
        pdfDropZone.addEventListener('dragleave', () => {
            pdfDropZone.classList.remove('dragover');
        });
        pdfDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            pdfDropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) {
                handlePDFFile(e.dataTransfer.files[0]);
            }
        });
        pdfFileInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                handlePDFFile(e.target.files[0]);
            }
        });
    }

    const removePdfBtn = document.getElementById('removePdfBtn');
    if (removePdfBtn) {
        removePdfBtn.addEventListener('click', () => {
            resetPdfUpload();
            toast("Fayl o'chirildi", "info");
        });
    }

    const generatePdfQrBtn = document.getElementById('generatePdfQrBtn');
    if (generatePdfQrBtn) {
        generatePdfQrBtn.addEventListener('click', () => {
            const title = document.getElementById('pdfBookTitle').value.trim();
            const author = document.getElementById('pdfBookAuthor').value.trim();
            if (!title || !author) {
                toast("Kitob nomi va muallifini to'ldiring!", "error");
                return;
            }
            const isbn = document.getElementById('pdfBookIsbn').value.trim();
            const shelf = document.getElementById('pdfBookShelf').value.trim();
            const pdfId = currentPdfId || ('pdf_' + new Date().getTime());

            let originUrl = window.location.origin;
            if (window.LAN_IP && (originUrl.includes('127.0.0.1') || originUrl.includes('localhost'))) {
                originUrl = `http://${window.LAN_IP}:${window.LAN_PORT || window.location.port}`;
            }
            const safeTitle = title.replace(/[^\w\s\u0400-\u04FF\-]/g, '').trim().replace(/\s+/g, '_');
            const appUrl = originUrl + `/pdf_books/${encodeURIComponent(safeTitle)}.pdf`;
            const qrData = appUrl;

            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}&color=000000&bgcolor=ffffff`;
            const preview = document.getElementById('qrPreview');
            preview.innerHTML = `
                <div class="qr-success" style="text-align: center; color: white;">
                    <div class="qr-img-wrap" style="background: white; padding: 10px; display: inline-block; border-radius: 12px; margin-bottom: 12px;">
                        <img src="${qrUrl}" alt="QR kod" width="220" height="220">
                    </div>
                    <h4 style="margin-bottom: 4px; font-size: 16px;">${title}</h4>
                    <p style="font-size:12px; color:rgba(255,255,255,0.7);">${author} • ${isbn}</p>
                    <div style="margin: 8px 0; font-size: 11px; padding: 6px; background: rgba(56, 189, 248, 0.1); color: #38bdf8; border-radius: 6px; border: 1px solid rgba(56, 189, 248, 0.2);">
                        <i class="fa-solid fa-cloud-arrow-up"></i> PDF fayl IndexedDB saqlagichiga bog'landi.
                    </div>
                    <div class="qr-download-btns" style="display: flex; gap: 8px; justify-content: center; margin-top: 12px;">
                        <button class="btn btn-primary" style="flex: 1;" onclick="downloadQrImage('${qrUrl}', 'qr-${title.replace(/'/g, "\\'")}.png')">
                            <i class="fa-solid fa-download"></i> QR Yuklash
                        </button>
                        <button class="btn btn-outline" style="flex: 1; opacity: 0.7; cursor: default;" disabled>
                           <i class="fa-solid fa-circle-check" style="color: var(--success);"></i> Qo'shildi
                        </button>
                    </div>
                </div>
            `;

            addPdfBookDirect(pdfId, title, author, isbn, shelf);

            toast("PDF QR-Kodi yaratildi va kitob fondga qo'shildi!", "success");
        });
    }

    const addPdfToFundBtn = document.getElementById('addPdfToFundBtn');
    if (addPdfToFundBtn) {
        addPdfToFundBtn.addEventListener('click', () => {
            const title = document.getElementById('pdfBookTitle').value.trim();
            const author = document.getElementById('pdfBookAuthor').value.trim();
            if (!title || !author) {
                toast("Kitob nomi va muallifini to'ldiring!", "error");
                return;
            }
            const isbn = document.getElementById('pdfBookIsbn').value.trim();
            const shelf = document.getElementById('pdfBookShelf').value.trim();
            const pdfId = currentPdfId || ('pdf_' + new Date().getTime());

            addPdfBookDirect(pdfId, title, author, isbn, shelf);
        });
    }

    const prevBtn = document.getElementById('pdfPrevPage');
    const nextBtn = document.getElementById('pdfNextPage');
    const zoomInBtn = document.getElementById('pdfZoomIn');
    const zoomOutBtn = document.getElementById('pdfZoomOut');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentPdfPageNum <= 1) return;
            currentPdfPageNum--;
            renderPdfPage(currentPdfPageNum);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (!currentPdfDoc || currentPdfPageNum >= currentPdfDoc.numPages) return;
            currentPdfPageNum++;
            renderPdfPage(currentPdfPageNum);
        });
    }

    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
            if (currentPdfZoom >= 3.0) return;
            currentPdfZoom += 0.2;
            document.getElementById('pdfZoomVal').textContent = Math.round(currentPdfZoom * 100) + '%';
            renderPdfPage(currentPdfPageNum);
        });
    }

    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
            if (currentPdfZoom <= 0.6) return;
            currentPdfZoom -= 0.2;
            document.getElementById('pdfZoomVal').textContent = Math.round(currentPdfZoom * 100) + '%';
            renderPdfPage(currentPdfPageNum);
        });
    }

    initWordFeatures();
}

function initWordFeatures() {
    const wordDropZone = document.getElementById('wordDropZone');
    const wordFileInput = document.getElementById('wordFileInput');

    if (wordDropZone && wordFileInput) {
        wordDropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            wordDropZone.classList.add('dragover');
        });
        wordDropZone.addEventListener('dragleave', () => {
            wordDropZone.classList.remove('dragover');
        });
        wordDropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            wordDropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) {
                handleWordFile(e.dataTransfer.files[0]);
            }
        });
        wordFileInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                handleWordFile(e.target.files[0]);
            }
        });
    }

    const removeWordBtn = document.getElementById('removeWordBtn');
    if (removeWordBtn) {
        removeWordBtn.addEventListener('click', () => {
            resetWordUpload();
            toast("Word fayl o'chirildi", "info");
        });
    }

    const generateWordQrBtn = document.getElementById('generateWordQrBtn');
    if (generateWordQrBtn) {
        generateWordQrBtn.addEventListener('click', () => {
            const title = document.getElementById('wordBookTitle').value.trim();
            const author = document.getElementById('wordBookAuthor').value.trim();
            if (!title || !author) {
                toast("Kitob nomi va muallifini to'ldiring!", "error");
                return;
            }
            const isbn = document.getElementById('wordBookIsbn').value.trim();
            const shelf = document.getElementById('wordBookShelf').value.trim();
            const wordId = currentWordId || ('word_' + new Date().getTime());

            let originUrl = window.location.origin;
            if (window.LAN_IP && (originUrl.includes('127.0.0.1') || originUrl.includes('localhost'))) {
                originUrl = `http://${window.LAN_IP}:${window.LAN_PORT || window.location.port}`;
            }
            const safeTitle = title.replace(/[^\w\s\u0400-\u04FF\-]/g, '').trim().replace(/\s+/g, '_');
            const appUrl = originUrl + `/word_books/${encodeURIComponent(safeTitle)}.docx`;
            const qrData = appUrl;

            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrData)}&color=000000&bgcolor=ffffff`;
            const preview = document.getElementById('qrPreview');
            preview.innerHTML = `
                <div class="qr-success" style="text-align: center; color: white;">
                    <div class="qr-img-wrap" style="background: white; padding: 10px; display: inline-block; border-radius: 12px; margin-bottom: 12px;">
                        <img src="${qrUrl}" alt="QR kod" width="220" height="220">
                    </div>
                    <h4 style="margin-bottom: 4px; font-size: 16px;">${title}</h4>
                    <p style="font-size:12px; color:rgba(255,255,255,0.7);">${author} • ${isbn}</p>
                    <div style="margin: 8px 0; font-size: 11px; padding: 6px; background: rgba(43, 87, 154, 0.1); color: #38bdf8; border-radius: 6px; border: 1px solid rgba(43, 87, 154, 0.2);">
                        <i class="fa-solid fa-cloud-arrow-up"></i> Word hujjat IndexedDB xotirasiga bog'landi.
                    </div>
                    <div class="qr-download-btns" style="display: flex; gap: 8px; justify-content: center; margin-top: 12px;">
                        <button class="btn btn-primary" style="flex: 1; background: #2b579a;" onclick="downloadQrImage('${qrUrl}', 'qr-${title.replace(/'/g, "\\'")}.png')">
                            <i class="fa-solid fa-download"></i> QR Yuklash
                        </button>
                        <button class="btn btn-outline" style="flex: 1; opacity: 0.7; cursor: default;" disabled>
                           <i class="fa-solid fa-circle-check" style="color: var(--success);"></i> Qo'shildi
                        </button>
                    </div>
                </div>
            `;

            addWordBookDirect(wordId, title, author, isbn, shelf);

            toast("Word QR-Kodi yaratildi va kitob fondga qo'shildi!", "success");
        });
    }

    const addWordToFundBtn = document.getElementById('addWordToFundBtn');
    if (addWordToFundBtn) {
        addWordToFundBtn.addEventListener('click', () => {
            const title = document.getElementById('wordBookTitle').value.trim();
            const author = document.getElementById('wordBookAuthor').value.trim();
            if (!title || !author) {
                toast("Kitob nomi va muallifini to'ldiring!", "error");
                return;
            }
            const isbn = document.getElementById('wordBookIsbn').value.trim();
            const shelf = document.getElementById('wordBookShelf').value.trim();
            const wordId = currentWordId || ('word_' + new Date().getTime());

            addWordBookDirect(wordId, title, author, isbn, shelf);
        });
    }
}

// ============ REAL WEBCAM QR SCANNER LOGIC ============
let scannerStream = null;
let scannerAnimationFrameId = null;
let scannerActive = false;

window.startCameraScanner = function () {
    const video = document.getElementById('scannerVideo');
    if (!video) return;

    document.getElementById('scannerView').classList.remove('hidden');
    document.getElementById('scanResultView').classList.add('hidden');

    scannerActive = true;

    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        .then(stream => {
            scannerStream = stream;
            video.srcObject = stream;
            video.setAttribute("playsinline", true);
            video.play();

            requestAnimationFrame(scanFrameLoop);
            toast("Kamera ishga tushdi! QR-kodni ko'rsating.", "info");
        })
        .catch(err => {
            console.error("Camera access failed:", err);
            toast("Kamerani faollashtirishda xatolik! Simulyatsiya tugmasidan foydalaning.", "warning");
        });
};

function scanFrameLoop() {
    if (!scannerActive) return;

    const video = document.getElementById('scannerVideo');
    if (video && video.readyState === video.HAVE_ENOUGH_DATA) {
        let canvas = document.getElementById('scannerBufferCanvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'scannerBufferCanvas';
            canvas.style.display = 'none';
            document.body.appendChild(canvas);
        }

        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        if (typeof jsQR !== 'undefined') {
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "dontInvert",
            });

            if (code) {
                handleScannedQRData(code.data);
                return;
            }
        }
    }

    if (scannerActive) {
        scannerAnimationFrameId = requestAnimationFrame(scanFrameLoop);
    }
}

window.stopCameraScanner = function () {
    scannerActive = false;
    if (scannerAnimationFrameId) {
        cancelAnimationFrame(scannerAnimationFrameId);
        scannerAnimationFrameId = null;
    }
    if (scannerStream) {
        scannerStream.getTracks().forEach(track => track.stop());
        scannerStream = null;
    }
    const video = document.getElementById('scannerVideo');
    if (video) {
        video.srcObject = null;
    }
};

function handleScannedQRData(qrData) {
    try {
        stopCameraScanner();

        let data = null;

        if (qrData.startsWith('http://') || qrData.startsWith('https://')) {
            try {
                const url = new URL(qrData);
                const params = url.searchParams;
                if (params.get('pdfId')) {
                    data = {
                        type: 'pdf_book',
                        id: params.get('pdfId'),
                        title: params.get('title'),
                        author: params.get('author'),
                        isbn: params.get('isbn'),
                        shelf: params.get('shelf') || 'Javon-1'
                    };
                } else if (params.get('wordId')) {
                    data = {
                        type: 'word_book',
                        id: params.get('wordId'),
                        title: params.get('title'),
                        author: params.get('author'),
                        isbn: params.get('isbn'),
                        shelf: params.get('shelf') || 'Javon-3'
                    };
                } else if (params.get('isbn')) {
                    data = {
                        type: 'library_book',
                        title: params.get('title'),
                        author: params.get('author'),
                        isbn: params.get('isbn'),
                        shelf: params.get('shelf') || 'Javon-1',
                        status: params.get('status') || 'mavjud'
                    };
                }
            } catch (urlErr) {
                console.error("URL parser error in scanner:", urlErr);
            }
        }

        if (!data) {
            try {
                data = JSON.parse(qrData);
            } catch (parseErr) {
                data = { type: 'plain_text', title: qrData };
            }
        }

        if (data && data.title) {
            let book = DB.books.find(b => b.isbn === data.isbn || b.title.toLowerCase() === data.title.toLowerCase());

            if (!book) {
                book = {
                    id: DB.nextBookId++,
                    title: data.title,
                    author: data.author || 'Tashqi Kitob',
                    isbn: data.isbn || `978-9943-${Math.floor(Math.random() * 90 + 10)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9 + 1)}`,
                    shelf: data.shelf || 'Skanerlangan',
                    status: 'mavjud',
                    pdfId: data.type === 'pdf_book' ? data.id : null,
                    wordId: data.type === 'word_book' ? data.id : null
                };
                DB.books.unshift(book);
                saveDB();
                if (currentPage === 'kitoblar-fondi') renderBooks();
                toast(`Yangi kitob "${book.title}" aniqlandi va fondga qo'shildi!`, 'success');
            }

            scannedBook = book;

            document.getElementById('scannedTitle').textContent = book.title;
            document.getElementById('scannedAuthor').textContent = book.author;
            document.getElementById('scannedISBN').textContent = book.isbn || '—';
            document.getElementById('scannedShelf').textContent = book.shelf || '—';

            const statusEl = document.getElementById('scannedStatus');
            const statusLabel = { mavjud: 'Mavjud', berilgan: 'Berilgan', tamirda: "Ta'mirda" };
            statusEl.textContent = statusLabel[book.status] || book.status;
            statusEl.className = `badge-status ${book.status}`;

            document.getElementById('scannerView').classList.add('hidden');
            document.getElementById('scanResultView').classList.remove('hidden');

            const pdfBtnContainer = document.getElementById('scannerPdfButtonContainer') || (() => {
                const container = document.createElement('div');
                container.id = 'scannerPdfButtonContainer';
                const scanActions = document.querySelector('#scanResultView .scan-actions');
                if (scanActions) scanActions.after(container);
                return container;
            })();

            if (book.pdfId) {
                pdfBtnContainer.innerHTML = `<button class="btn pdf-read-btn-scanner w-full mt-8" onclick="readScannedBookPDF()"><i class="fa-solid fa-book-open"></i> Kitobni O'qish (PDF)</button>`;
            } else if (book.wordId) {
                pdfBtnContainer.innerHTML = `<button class="btn pdf-read-btn-scanner w-full mt-8" style="background:#2b579a;" onclick="readScannedBookWord()"><i class="fa-solid fa-file-word"></i> Kitobni O'qish (Word)</button>`;
            } else {
                pdfBtnContainer.innerHTML = '';
            }

            if (typeof populateStudentSelect === 'function') populateStudentSelect();
            toast("QR-Kod ma'lumotlari muvaffaqiyatli aniqlandi!", 'success');
        } else {
            toast("Mos kelmaydigan QR-kod!", 'error');
            setTimeout(() => { if (scannerActive) requestAnimationFrame(scanFrameLoop); }, 2000);
        }
    } catch (e) {
        console.error(e);
        toast("Skanerlashda xatolik yuz berdi!", 'error');
        setTimeout(() => { if (scannerActive) requestAnimationFrame(scanFrameLoop); }, 2000);
    }
}

// ============ LOGIN AND ROLES LOGIC ============
document.addEventListener('DOMContentLoaded', () => {
    showLoginScreen();
});

function showLoginScreen() {
    const loginScreen = document.getElementById('loginScreen');
    const mainAdminApp = document.getElementById('mainAdminApp');
    const studentCabinet = document.getElementById('studentCabinet');

    if (loginScreen) loginScreen.classList.remove('hidden');
    if (mainAdminApp) mainAdminApp.classList.add('hidden');
    if (studentCabinet) studentCabinet.classList.add('hidden');

    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginError').classList.add('hidden');
}

function handleLogin(e) {
    e.preventDefault();
    const userOrEmail = document.getElementById('loginUsername').value.trim();
    const pass = document.getElementById('loginPassword').value.trim();

    let user = DB.users.find(u => (u.username === userOrEmail || u.email === userOrEmail) && u.password === pass);

    if (!user) {
        let student = DB.students.find(s => (s.studentId === userOrEmail || s.name === userOrEmail) && s.password === pass);
        if (student) {
            user = {
                id: student.id,
                username: student.studentId,
                name: student.name,
                role: 'student'
            };
        }
    }

    if (user) {
        currentUser = user;
        document.getElementById('loginScreen').classList.add('hidden');
        renderUIForRole();
        toast(`Xush kelibsiz, ${user.name}!`, 'success');
    } else {
        document.getElementById('loginError').classList.remove('hidden');
    }
}

function renderUIForRole() {
    if (!currentUser) return;

    if (currentUser.role === 'admin' || currentUser.role === 'librarian') {
        document.getElementById('mainAdminApp').classList.remove('hidden');
        document.getElementById('studentCabinet').classList.add('hidden');

        const adminNameEl = document.getElementById('adminNameDisplay');
        const dashName = document.getElementById('dashGreetName');
        if (adminNameEl) adminNameEl.textContent = currentUser.name;
        if (dashName) dashName.textContent = currentUser.name;

        document.querySelectorAll('.nav-item[data-target]').forEach(item => {
            const target = item.getAttribute('data-target');
            if (target === 'bosh-sahifa' && !hasPermission('view_dashboard')) {
                item.style.display = 'none';
            } else if (target === 'tarix' && !hasPermission('view_history')) {
                item.style.display = 'none';
            } else if (target === 'hodimlar' && !hasPermission('manage_staff')) {
                item.style.display = 'none';
            } else if (target === 'sozlamalar' && !hasPermission('manage_settings')) {
                item.style.display = 'none';
            } else {
                item.style.display = 'flex';
            }
        });

        if (hasPermission('view_dashboard')) {
            navigateTo('bosh-sahifa');
        } else if (hasPermission('view_books')) {
            navigateTo('kitoblar-fondi');
        } else {
            navigateTo('kitoblar-fondi');
        }

        const addBookBtn = document.querySelector('.page-title-bar .btn-primary');
        if (addBookBtn && addBookBtn.closest('#kitoblar-fondi')) {
            if (!hasPermission('add_books')) {
                addBookBtn.style.display = 'none';
            } else {
                addBookBtn.style.display = 'flex';
            }
        }

        const addStudentBtn = document.querySelector('.page-title-bar .btn-primary');
        if (addStudentBtn && addStudentBtn.closest('#oquvchilar')) {
            if (!hasPermission('add_students')) {
                addStudentBtn.style.display = 'none';
            } else {
                addStudentBtn.style.display = 'flex';
            }
        }

    } else if (currentUser.role === 'student') {
        document.getElementById('mainAdminApp').classList.add('hidden');
        document.getElementById('studentCabinet').classList.remove('hidden');

        document.getElementById('studentWelcomeName').textContent = currentUser.name;
        document.getElementById('studentNavName').textContent = currentUser.name;

        navStudent('student-qidiruv');
    }
}

function logout() {
    currentUser = null;
    showLoginScreen();
    toast("Tizimdan chiqildi", "info");
}

function navStudent(pageId) {
    document.querySelectorAll('.student-sidebar .nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('#studentCabinet .page-section').forEach(el => el.classList.remove('active'));

    const targetLink = document.querySelector(`.student-sidebar .nav-item[data-target="${pageId}"]`);
    if (targetLink) targetLink.classList.add('active');

    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');

    if (pageId === 'student-qidiruv') renderStudentBooks();
    if (pageId === 'student-tarix') renderStudentHistory();
}

function renderStudentBooks() {
    const q = (document.getElementById('studentBookSearch').value || '').toLowerCase();
    const grid = document.getElementById('studentBooksGrid');

    let books = DB.books;
    if (q) books = books.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));

    grid.innerHTML = books.map(b => `
        <div class="student-book-card">
            <div class="student-book-title">${b.title}</div>
            <div class="student-book-author">${b.author} • ${b.isbn}</div>
            <div style="font-size: 13px; color: var(--text-3); margin-bottom: 8px;">Holati: ${b.status}</div>
            <div class="student-book-actions">
                ${b.pdfId ? `<button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px; color: #38bdf8; border-color: rgba(56,189,248,0.4)" onclick="openPDFReader('${b.pdfId}', '${b.title.replace(/'/g, "\\'")}')"><i class="fa-solid fa-book-open"></i> O'qish</button>` : ''}
            </div>
        </div>
    `).join('') || '<div style="grid-column: 1/-1; text-align: center; color: var(--text-3); padding: 32px;">Kitoblar topilmadi</div>';
}

function renderStudentHistory() {
    const tbody = document.getElementById('studentHistoryBody');
    const myHistory = DB.history.filter(h => h.student === currentUser.name);

    tbody.innerHTML = myHistory.map(h => `
        <tr>
            <td>${h.date}</td>
            <td>${h.action === 'olish' ? '<span style="color:var(--danger)">Oldim</span>' : '<span style="color:var(--success)">Qaytardim</span>'}</td>
            <td><strong>${h.book}</strong></td>
        </tr>
    `).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text-3);padding:24px;">Tarix bo\'sh</td></tr>';
}

function toggleRegisterMode(showRegister) {
    if (showRegister) {
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('registerForm').classList.remove('hidden');
    } else {
        document.getElementById('loginForm').classList.remove('hidden');
        document.getElementById('registerForm').classList.add('hidden');
    }
}

// ============ TUZATILGAN REGISTER FUNCTION ============
function handleRegister(e) {
    e.preventDefault();
    const errorBox = document.getElementById('registerError');
    if (errorBox) errorBox.classList.add('hidden');

    const lastName = formatFullName(document.getElementById('regLastName').value.trim());
    const firstName = formatFullName(document.getElementById('regFirstName').value.trim());
    const patronymic = formatFullName(document.getElementById('regPatronymic').value.trim());

    const day = document.getElementById('regDay').value.trim();
    const month = document.getElementById('regMonth').value.trim();
    const year = document.getElementById('regYear').value.trim();

    const gender = document.getElementById('regGender').value;
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value.trim();

    const birthCheck = validateBirthDate(day, month, year);
    if (!birthCheck.valid) {
        showError(birthCheck.message);
        return;
    }

    const fullName = `${lastName} ${firstName} ${patronymic}`;
    const birthDateFormatted = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

    const showError = (msg) => {
        if (errorBox) { errorBox.textContent = msg; errorBox.classList.remove('hidden'); }
        else toast(msg, 'error');
    };

    if (!/^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(phone)) {
        showError("Telefon raqami to'liq emas! Format: +998 90 123 45 67");
        return;
    }

    const passCheck = validateStrongPassword(password);
    if (!passCheck.valid) {
        showError(passCheck.message);
        return;
    }

    const studentId = generateStudentId();

    const newStudent = {
        id: DB.nextStudentId++,
        name: fullName,
        lastName,
        firstName,
        patronymic,
        birthDate: birthDateFormatted,
        gender,
        studentId: studentId,
        phone: phone || '—',
        books: 0,
        status: 'faol',
        password: password,
        reservations: [],
        activeLoans: []
    };

    DB.students.unshift(newStudent);
    saveDB();

    currentUser = {
        id: newStudent.id,
        username: newStudent.studentId,
        name: newStudent.name,
        role: 'student'
    };

    document.getElementById('loginScreen').classList.add('hidden');
    renderUIForRole();
    toast(`Muvaffaqiyatli ro'yxatdan o'tdingiz! Login: ${studentId}`, 'success');
}

function navStudent(pageId) {
    document.querySelectorAll('.student-sidebar .nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('#studentCabinet .page-section').forEach(el => el.classList.remove('active'));

    const targetLink = document.querySelector(`.student-sidebar .nav-item[data-target="${pageId}"]`);
    if (targetLink) targetLink.classList.add('active');

    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');

    if (pageId === 'student-qidiruv') renderStudentBooks();
    if (pageId === 'student-tarix') renderStudentHistory();
    if (pageId === 'student-qarzdorlik') renderStudentDebts();
}

function openStudentScanner() {
    openModal('scannerModal');
    const simBtn = document.getElementById('simulateScanBtn');
    if (simBtn) {
        simBtn.onclick = () => {
            const sampleBook = DB.books[Math.floor(Math.random() * DB.books.length)];
            if (sampleBook) {
                stopCameraScanner();
                handleStudentScannedBook(sampleBook);
            } else {
                toast("Fondda kitob yo'q!", "error");
            }
        };
    }
}

function handleStudentScannedBook(book) {
    document.getElementById('scannerView').classList.add('hidden');
    document.getElementById('scanResultView').classList.remove('hidden');

    document.getElementById('scannedTitle').textContent = book.title;
    document.getElementById('scannedAuthor').textContent = book.author;
    document.getElementById('scannedISBN').textContent = book.isbn || '—';
    document.getElementById('scannedShelf').textContent = book.shelf || '—';

    const statusEl = document.getElementById('scannedStatus');
    statusEl.textContent = book.status;
    statusEl.className = `badge-status ${book.status}`;

    const student = DB.students.find(s => s.id === currentUser.id);
    const hasBook = student.activeLoans && student.activeLoans.some(l => l.bookId === book.id);

    const actionsContainer = document.querySelector('#scanResultView .scan-actions');
    if (actionsContainer) {
        if (hasBook) {
            actionsContainer.innerHTML = `
                <button class="btn btn-outline flex-1" onclick="studentReturnBook(${book.id})"><i class="fa-solid fa-rotate-left"></i> Kitobni Qaytarish</button>
            `;
        } else if (book.status === 'mavjud') {
            actionsContainer.innerHTML = `
                <button class="btn btn-primary flex-1" onclick="studentBorrowBook(${book.id})"><i class="fa-solid fa-hand-holding-hand"></i> Kitobni Olish</button>
            `;
        } else {
            actionsContainer.innerHTML = `
                <button class="btn btn-ghost flex-1" disabled><i class="fa-solid fa-ban"></i> Kitob mavjud emas</button>
            `;
        }
    }

    const studentSelect = document.getElementById('studentSelectWrapper');
    if (studentSelect) studentSelect.classList.add('hidden');

    toast("QR-Kod ma'lumotlari muvaffaqiyatli aniqlandi!", 'success');
}

function studentBorrowBook(bookId) {
    const book = DB.books.find(b => b.id === bookId);
    const student = DB.students.find(s => s.id === currentUser.id);

    if (book && student && book.status === 'mavjud') {
        book.status = 'berilgan';
        student.books = (student.books || 0) + 1;

        if (!student.activeLoans) student.activeLoans = [];
        student.activeLoans.push({
            bookId: book.id,
            title: book.title,
            date: new Date().toLocaleDateString()
        });

        addHistoryEntry('olish', book.title, student.name);
        saveDB();

        closeModal('scannerModal');
        toast(`"${book.title}" kitobini oldingiz!`, 'success');

        if (currentPage === 'student-qarzdorlik') renderStudentDebts();
    }
}

function studentReturnBook(bookId) {
    const book = DB.books.find(b => b.id === bookId);
    const student = DB.students.find(s => s.id === currentUser.id);

    if (book && student) {
        book.status = 'mavjud';
        student.books = Math.max(0, (student.books || 0) - 1);

        if (student.activeLoans) {
            student.activeLoans = student.activeLoans.filter(l => l.bookId !== bookId);
        }

        addHistoryEntry('qaytarish', book.title, student.name);
        saveDB();

        closeModal('scannerModal');
        toast(`"${book.title}" kitobini qaytardingiz!`, 'success');

        if (currentPage === 'student-qarzdorlik') renderStudentDebts();
    }
}

function reserveBook(bookId) {
    const book = DB.books.find(b => b.id === bookId);
    const student = DB.students.find(s => s.id === currentUser.id);

    if (book && student) {
        if (!student.reservations) student.reservations = [];

        if (student.reservations.some(r => r.bookId === bookId)) {
            toast("Bu kitobni allaqachon bron qilgansiz!", 'warning');
            return;
        }

        student.reservations.push({
            bookId: book.id,
            title: book.title,
            date: new Date().toLocaleDateString()
        });

        saveDB();
        toast(`"${book.title}" bron qilindi!`, 'success');
    }
}

function renderStudentBooks() {
    const q = (document.getElementById('studentBookSearch').value || '').toLowerCase();
    const grid = document.getElementById('studentBooksGrid');

    let books = DB.books;
    if (q) books = books.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));

    grid.innerHTML = books.map(b => `
        <div class="student-book-card">
            <div class="student-book-title">${b.title}</div>
            <div class="student-book-author">${b.author} • ${b.isbn}</div>
            <div style="font-size: 13px; color: var(--text-3); margin-bottom: 8px;">Holati: ${b.status}</div>
            <div class="student-book-actions" style="display:flex; gap:8px;">
                ${b.status !== 'mavjud' ? `<button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px; border-color: var(--warning); color: var(--warning);" onclick="reserveBook(${b.id})"><i class="fa-solid fa-clock"></i> Bron qilish</button>` : ''}
                ${b.pdfId ? `<button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px; color: #38bdf8; border-color: rgba(56,189,248,0.4)" onclick="openPDFReader('${b.pdfId}', '${b.title.replace(/'/g, "\\'")}')"><i class="fa-solid fa-book-open"></i> O'qish</button>` : ''}
            </div>
        </div>
    `).join('') || '<div style="grid-column: 1/-1; text-align: center; color: var(--text-3); padding: 32px;">Kitoblar topilmadi</div>';
}

function renderStudentDebts() {
    const student = DB.students.find(s => s.id === currentUser.id);
    if (!student) return;

    const activeLoans = student.activeLoans || [];
    const reservations = student.reservations || [];

    document.getElementById('studentActiveBooksCount').textContent = activeLoans.length;
    document.getElementById('studentReservedBooksCount').textContent = reservations.length;

    let totalDebt = 0;

    const loanDays = DB.settings.loanDays || 15;
    const penaltyPerDay = 5000;

    const tbody = document.getElementById('studentActiveBooksBody');
    tbody.innerHTML = activeLoans.map(l => {
        let parts = l.date.split(/[./-]/);
        let loanDate = new Date();
        if (parts.length === 3) {
            loanDate = new Date(l.date);
        }

        const diffTime = Math.abs(new Date() - loanDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let statusHtml = '<span class="badge-status success">Meyorida</span>';
        if (diffDays > loanDays) {
            const overdueDays = diffDays - loanDays;
            totalDebt += overdueDays * penaltyPerDay;
            statusHtml = `<span class="badge-status danger">Kechikkan (${overdueDays} kun)</span>`;
        }

        return `
            <tr>
                <td><strong>${l.title}</strong></td>
                <td>${l.date}</td>
                <td>${statusHtml}</td>
            </tr>
        `;
    }).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text-3);padding:24px;">Hozirda qo\'lingizda kitoblar yo\'q</td></tr>';

    document.getElementById('studentDebtAmount').textContent = totalDebt.toLocaleString('uz-UZ');
}

// ============ NOTIFICATIONS & DEADLINES ============
function addNotification(type, text) {
    if (!DB.notifications) DB.notifications = [];
    DB.notifications.unshift({
        id: Date.now(),
        type: type, 
        text: text,
        time: Date.now(),
        read: false
    });
    if (DB.notifications.length > 50) DB.notifications = DB.notifications.slice(0, 50);
    saveDB();
    renderNotifications();
}

function renderNotifications() {
    const list = document.getElementById('notifList');
    const dot = document.getElementById('notifDot');
    if (!list || !dot) return;

    if (!DB.notifications || DB.notifications.length === 0) {
        list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-3);font-size:14px">Bildirishnomalar yo\'q</div>';
        dot.style.display = 'none';
        return;
    }

    const unreadCount = DB.notifications.filter(n => !n.read).length;
    dot.style.display = unreadCount > 0 ? 'block' : 'none';

    const timeAgo = (ts) => {
        const diff = Math.floor((Date.now() - ts) / 1000);
        if (diff < 60) return "Hozirgina";
        if (diff < 3600) return `${Math.floor(diff/60)} daqiqa oldin`;
        if (diff < 86400) return `${Math.floor(diff/3600)} soat oldin`;
        return `${Math.floor(diff/86400)} kun oldin`;
    };

    const iconMap = {
        'warning': '<i class="fa-solid fa-triangle-exclamation"></i>',
        'success': '<i class="fa-solid fa-check"></i>',
        'info': '<i class="fa-solid fa-info"></i>',
        'error': '<i class="fa-solid fa-circle-xmark"></i>'
    };

    list.innerHTML = DB.notifications.map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}" onclick="markNotifRead(${n.id})" style="cursor:pointer;">
            <div class="notif-icon ${n.type}">${iconMap[n.type] || iconMap['info']}</div>
            <div>
                <p>${n.text}</p><span>${timeAgo(n.time)}</span>
            </div>
        </div>
    `).join('');
}

function markNotifRead(id) {
    const n = DB.notifications.find(x => x.id === id);
    if (n) {
        n.read = true;
        saveDB();
        renderNotifications();
    }
}

function clearNotifications() {
    DB.notifications = [];
    saveDB();
    renderNotifications();
    toast('Bildirishnomalar tozalandi', 'info');
}

function checkDeadlines() {
    if (!DB.books) return;
    const now = Date.now();
    const twoDaysMs = 2 * 86400000;
    
    DB.books.forEach(b => {
        if (b.status === 'berilgan' && b.dueDate && b.borrower) {
            const timeDiff = b.dueDate - now;
            if (timeDiff <= twoDaysMs && timeDiff > 0) {
                const warningMsg = `Diqqat: ${b.borrower}ning "${b.title}" kitobini topshirishiga 2 kundan kam vaqt qoldi!`;
                const alreadyNotified = DB.notifications.some(n => 
                    n.text === warningMsg && (now - n.time) < 86400000
                );
                
                if (!alreadyNotified) {
                    addNotification('warning', warningMsg);
                }
            } else if (timeDiff <= 0) {
                const overdueMsg = `MUDDATI O'TGAN: ${b.borrower} "${b.title}" kitobini topshirishi kerak edi!`;
                const alreadyNotified = DB.notifications.some(n => 
                    n.text === overdueMsg && (now - n.time) < 86400000
                );
                if (!alreadyNotified) {
                    addNotification('error', overdueMsg);
                }
            }
        }
    });
}