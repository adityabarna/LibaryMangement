import sqlite3

DB_NAME = "library_web.db"

def get_connection():
    # Return a connection to DB formatted as dictionary for easier JSON serialization
    conn = sqlite3.connect(DB_NAME, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def create_tables():
    conn = get_connection()
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS books (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            isbn TEXT UNIQUE NOT NULL,
            status TEXT DEFAULT 'Available'
        )
    ''')
    
    # Check if table is empty to insert dummy data
    c.execute('SELECT COUNT(*) FROM books')
    if c.fetchone()[0] == 0:
        c.execute('INSERT INTO books (id, title, author, isbn, status) VALUES (?, ?, ?, ?, ?)', 
                 ("1", "The Pragmatic Programmer", "Andrew Hunt", "978-0135957059", "Available"))
        c.execute('INSERT INTO books (id, title, author, isbn, status) VALUES (?, ?, ?, ?, ?)', 
                 ("2", "Clean Code", "Robert C. Martin", "978-0132350884", "Issued"))
    conn.commit()
    conn.close()

def add_book(book_id, title, author, isbn):
    conn = get_connection()
    c = conn.cursor()
    try:
        c.execute('INSERT INTO books (id, title, author, isbn) VALUES (?, ?, ?, ?)', (book_id, title, author, isbn))
        conn.commit()
        return True
    except sqlite3.IntegrityError:
        return False
    finally:
        conn.close()

def view_all_books():
    conn = get_connection()
    c = conn.cursor()
    c.execute('SELECT * FROM books ORDER BY id DESC')
    data = [dict(row) for row in c.fetchall()]
    conn.close()
    return data

def update_status(book_id, new_status):
    conn = get_connection()
    c = conn.cursor()
    c.execute('UPDATE books SET status=? WHERE id=?', (new_status, book_id))
    conn.commit()
    conn.close()

def delete_book(book_id):
    conn = get_connection()
    c = conn.cursor()
    c.execute('DELETE FROM books WHERE id=?', (book_id,))
    conn.commit()
    conn.close()
