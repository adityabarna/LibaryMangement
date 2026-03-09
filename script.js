// API Configuration
const API_URL = 'http://localhost:8000';
let booksData = [];
let currentFilter = 'all';

// DOM Elements
const dashboardTotal = document.getElementById('stat-total');
const dashboardAvailable = document.getElementById('stat-available');
const dashboardIssued = document.getElementById('stat-issued');

const recentBooksList = document.getElementById('recent-books-list');
const inventoryList = document.getElementById('inventory-list');
const emptyState = document.getElementById('empty-state');

const searchInput = document.getElementById('global-search');
const filterBtns = document.querySelectorAll('.filter-btn');

// View Switching
const navItems = document.querySelectorAll('.nav-item');
const pageSections = document.querySelectorAll('.page-section');
const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');

const sectionData = {
    'dashboard': { title: 'Dashboard Overview', subtitle: 'Welcome back, here\'s what\'s happening today.' },
    'inventory': { title: 'Books Stack', subtitle: 'Manage your entire library collection here.' }
};

// Modal Elements
const addBookBtn = document.getElementById('btn-add-book');
const modalOverlay = document.getElementById('add-book-modal');
const closeBtns = document.querySelectorAll('.close-modal');
const addBookForm = document.getElementById('add-book-form');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchBooks(); // Load data from backend on startup
    setupEventListeners();
});

// Fetch Books from Backend
async function fetchBooks() {
    try {
        const response = await fetch(`${API_URL}/books`);
        if(response.ok) {
            booksData = await response.json();
            updateData();
        } else {
            console.error("Failed to fetch books.");
        }
    } catch (error) {
        console.error('Error fetching books from backend (Make sure FastAPI is running on port 8000!):', error);
    }
}

// Event Listeners Setup
function setupEventListeners() {
    // Navigation Dropdown
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.getAttribute('data-target');
            if(target) switchTab(target);
        });
    });

    // Modal Actions
    addBookBtn.addEventListener('click', () => {
        modalOverlay.classList.add('show');
    });

    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modalOverlay.classList.remove('show');
            addBookForm.reset();
        });
    });

    // Close modal on outside click
    modalOverlay.addEventListener('click', (e) => {
        if(e.target === modalOverlay) {
            modalOverlay.classList.remove('show');
            addBookForm.reset();
        }
    });

    // Add Book Submission (API POST Call)
    addBookForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('book-title').value;
        const author = document.getElementById('book-author').value;
        const isbn = document.getElementById('book-isbn').value;

        const newBook = { title, author, isbn };
        
        try {
            const res = await fetch(`${API_URL}/books`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newBook)
            });
            
            if(res.ok) {
                await fetchBooks(); // Refresh UI with new database state
                modalOverlay.classList.remove('show');
                addBookForm.reset();
            } else {
                alert("Failed to add book. ISBN might not be unique.");
            }
        } catch (error) {
            console.error('Error adding book:', error);
            alert("Network error: Ensure the backend is running.");
        }
    });

    // Search
    searchInput.addEventListener('input', (e) => {
        renderInventory(e.target.value.toLowerCase());
    });

    // Filtering
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderInventory(searchInput.value.toLowerCase());
        });
    });
}

// Functions
function switchTab(tabId) {
    navItems.forEach(i => i.classList.remove('active'));
    pageSections.forEach(s => s.classList.remove('active'));

    const targetNav = document.querySelector(`[data-target="${tabId}"]`);
    if(targetNav) targetNav.classList.add('active');
    
    document.getElementById(tabId).classList.add('active');
    
    pageTitle.textContent = sectionData[tabId].title;
    pageSubtitle.textContent = sectionData[tabId].subtitle;
}

function updateData() {
    updateDashboardStats();
    renderRecentBooks();
    renderInventory(searchInput.value.toLowerCase());
}

function updateDashboardStats() {
    dashboardTotal.textContent = booksData.length;
    dashboardAvailable.textContent = booksData.filter(b => b.status === 'Available').length;
    dashboardIssued.textContent = booksData.filter(b => b.status === 'Issued').length;
}

function renderRecentBooks() {
    recentBooksList.innerHTML = '';
    const recent = booksData.slice(0, 5); // Take first 5 items
    
    recent.forEach(book => {
        const badgeClass = book.status === 'Available' ? 'available' : 'issued';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="book-info-cell">
                    <strong>${book.title}</strong>
                    <span>${book.author}</span>
                </div>
            </td>
            <td>${book.isbn}</td>
            <td><span class="badge ${badgeClass}">${book.status}</span></td>
        `;
        recentBooksList.appendChild(tr);
    });
}

function renderInventory(searchQuery = '') {
    inventoryList.innerHTML = '';
    
    let filteredBooks = booksData.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchQuery) ||
                              book.isbn.toLowerCase().includes(searchQuery) ||
                              book.author.toLowerCase().includes(searchQuery);
                              
        const matchesFilter = currentFilter === 'all' || book.status === currentFilter;
        
        return matchesSearch && matchesFilter;
    });

    if (filteredBooks.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        
        filteredBooks.forEach(book => {
            const isAvailable = book.status === 'Available';
            const badgeClass = isAvailable ? 'available' : 'issued';
            const actionText = isAvailable ? 'Issue' : 'Return';
            const actionIcon = isAvailable ? 'fa-arrow-right-from-bracket' : 'fa-arrow-right-to-bracket';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="book-info-cell">
                        <strong>${book.title}</strong>
                        <span>${book.author}</span>
                    </div>
                </td>
                <td><span style="color:var(--text-muted);font-family:monospace;">${book.isbn}</span></td>
                <td><span class="badge ${badgeClass}">${book.status}</span></td>
                <td class="text-right">
                    <div class="action-buttons">
                        <button class="btn btn-secondary btn-small" onclick="toggleStatus('${book.id}', '${book.status}')" title="${actionText} Book">
                            <i class="fa-solid ${actionIcon}"></i>
                        </button>
                        <button class="btn btn-secondary btn-small" onclick="deleteBook('${book.id}')" style="color:var(--accent-red);" title="Delete Book">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            inventoryList.appendChild(tr);
        });
    }
}

// Window actions (globally accessible based on onclick handlers)
window.switchTab = switchTab;

window.toggleStatus = async function(id, currentStatus) {
    const newStatus = currentStatus === 'Available' ? 'Issued' : 'Available';
    try {
        const res = await fetch(`${API_URL}/books/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if(res.ok){
            await fetchBooks();
        }
    } catch(err) {
        console.error("Error updating status:", err);
        alert("Failed to update status. Make sure the backend API is running.");
    }
}

window.deleteBook = async function(id) {
    if(confirm("Are you sure you want to delete this book from the library database?")) {
        try {
            const res = await fetch(`${API_URL}/books/${id}`, {
                method: 'DELETE'
            });
            if(res.ok) {
                await fetchBooks();
            }
        } catch(err) {
            console.error("Error deleting book:", err);
            alert("Failed to delete book. Make sure the backend API is running.");
        }
    }
}
