// --- 1. Logika Dark/Light Mode ---
const themeToggleBtn = document.getElementById('theme-toggle');
let isDarkMode = false;

function loadTheme() {
    try {
        const storedTheme = localStorage.getItem('theme');
        if (storedTheme === 'dark') {
            isDarkMode = true;
            document.body.classList.add('dark-mode');
        } else {
            isDarkMode = false;
            document.body.classList.remove('dark-mode');
        }
    } catch (error) { console.error("Gagal memuat tema:", error); }
}

function toggleTheme() {
    isDarkMode = !isDarkMode;
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        try { localStorage.setItem('theme', 'dark'); } catch (e) { console.error(e); }
    } else {
        document.body.classList.remove('dark-mode');
        try { localStorage.setItem('theme', 'light'); } catch (e) { console.error(e); }
    }
}

themeToggleBtn.addEventListener('click', toggleTheme);
loadTheme(); // Panggil segera

// --- 2. Ambil Elemen DOM ---
const bookGrid = document.getElementById('book-grid');
const loadingPlaceholder = document.getElementById('loading-placeholder');
const addBookBtn = document.getElementById('add-book-btn');
const modal = document.getElementById('add-book-modal');
const addBookForm = document.getElementById('add-book-form');
const cancelBtn = document.getElementById('cancel-btn');
const titleInput = document.getElementById('book-title');
const authorInput = document.getElementById('book-author');
const yearInput = document.getElementById('book-year');

// URL ke file backend PHP Anda
// (Ini berfungsi karena script.js dan api.php berada di folder yang sama)
const API_URL = 'api.php'; 

// --- 3. Logika CRUD (Client-side) ---

/**
 * READ (Baca): Mengambil semua buku dari server
 */
async function fetchBooks() {
    loadingPlaceholder.style.display = 'block';
    
    try {
        const formData = new FormData();
        formData.append('action', 'read');
        
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const result = await response.json();
        
        if (result.success) {
            renderBooks(result.data);
        } else {
            throw new Error(result.error);
        }

    } catch (error) {
        console.error('Gagal mengambil buku:', error);
        loadingPlaceholder.innerHTML = '<p>Gagal memuat buku. Pastikan server PHP dan database MySQL berjalan.</p>';
    }
}

/**
 * Render buku ke UI
 */
function renderBooks(books) {
    bookGrid.innerHTML = ''; // Kosongkan grid
    
    if (books.length === 0) {
        bookGrid.innerHTML = '<div class="placeholder"><p>Belum ada buku di perpustakaan Anda. Klik "Tambah Buku Baru" untuk memulai.</p></div>';
        return;
    }
    
    books.forEach(book => {
        const card = document.createElement('div');
        // book.isRead adalah '0' or '1' dari MySQL, ubah jadi boolean
        const isRead = book.isRead == 1; 
        
        card.className = `book-card ${isRead ? 'is-read' : ''}`;
        card.dataset.id = book.id;
        
        card.innerHTML = `
            ${isRead ? '<i class="fas fa-check-circle read-status"></i>' : ''}
            <div>
                <h3>${book.title}</h3>
                <p>Oleh ${book.author} (${book.year})</p>
            </div>
            <div class="card-actions">
                <button class="icon-btn read-btn" data-id="${book.id}" data-read-status="${isRead}" aria-label="Tandai Selesai">
                    <i class="fas ${isRead ? 'fa-book-open' : 'fa-check'}"></i>
                </button>
                <button class="icon-btn delete-btn" data-id="${book.id}" aria-label="Hapus">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        bookGrid.appendChild(card);
    });
    
    // Tambahkan event listener ke tombol yang baru dibuat
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', handleDeleteBook);
    });
    document.querySelectorAll('.read-btn').forEach(btn => {
        btn.addEventListener('click', handleToggleRead);
    });
}

/**
 * CREATE (Buat): Menambahkan buku baru
 */
async function handleAddBook(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('action', 'create');
    formData.append('title', titleInput.value);
    formData.append('author', authorInput.value);
    formData.append('year', yearInput.value);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        
        if (result.success) {
            addBookForm.reset();
            closeModal();
            fetchBooks(); // Ambil ulang data
        } else {
            alert('Gagal menyimpan buku: ' + result.error);
        }
    } catch (error) {
        console.error("Error saat menambah buku:", error);
    }
}

/**
 * UPDATE (Perbarui): Toggle status 'isRead'
 */
async function handleToggleRead(e) {
    const id = e.currentTarget.dataset.id;
    const currentStatus = e.currentTarget.dataset.readStatus === 'true'; // status saat ini (sebelum diklik)
    
    const formData = new FormData();
    formData.append('action', 'update');
    formData.append('id', id);
    formData.append('isRead', currentStatus ? 0 : 1); // Kirim nilai kebalikannya

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        
        if (result.success) {
            fetchBooks(); // Ambil ulang data
        } else {
            alert('Gagal update status: ' + result.error);
        }
    } catch (error) {
        console.error("Error saat update status:", error);
    }
}

/**
 * DELETE (Hapus): Menghapus buku
 */
async function handleDeleteBook(e) {
    const id = e.currentTarget.dataset.id;
    
    if (!confirm("Apakah Anda yakin ingin menghapus buku ini?")) {
        return;
    }

    const formData = new FormData();
    formData.append('action', 'delete');
    formData.append('id', id);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        
        if (result.success) {
            fetchBooks(); // Ambil ulang data
        } else {
            alert('Gagal menghapus buku: ' + result.error);
        }
    } catch (error) {
        console.error("Error saat menghapus buku:", error);
    }
}

// --- 4. Logika Modal ---
function openModal() {
    modal.classList.add('active');
}
function closeModal() {
    modal.classList.remove('active');
    addBookForm.reset();
}

addBookBtn.addEventListener('click', openModal);
cancelBtn.addEventListener('click', closeModal);
addBookForm.addEventListener('submit', handleAddBook);

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// --- 5. Inisialisasi Aplikasi ---
fetchBooks(); // Panggil fungsi ini saat halaman dimuat